import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { addImageUses, classifyImageResponse, IMAGES_PER_RUN, isStoreImageAddress, nextImageState, type ImageCheckProgress, type ImageOutcome, type ImageUse } from "./image-check-rules";
import { fillGameGenres } from "./game-genres.server";
import { fillSteamArtwork } from "./steam-art.server";
import { fillPlayTags } from "./play-tags.server";

const SOURCE_PAGE = 1000;
// The server allows six outside requests at a time; more would only queue.
const AT_ONCE = 6;
// One call stops testing after this long and leaves the rest to the next call.
const TIME_BUDGET_MS = 40_000;

// Asks the way a reader's browser does: some stores refuse anything that names itself a checker,
// which flagged images that load fine for readers.
const BROWSER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const MAX_REDIRECTS = 3;

async function probe(url: string): Promise<{ outcome: ImageOutcome; status: number | null }> {
  try {
    // Each address is vetted before it is requested, redirects included, so the check only ever reaches known store image hosts.
    let address = url;
    let res: Response | null = null;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (!isStoreImageAddress(address)) return { outcome: "unsure", status: null };
      res = await fetch(address, {
        headers: { accept: "image/avif,image/webp,image/*,*/*;q=0.8", "user-agent": BROWSER_AGENT, referer: "https://gameode.net/" },
        redirect: "manual",
        signal: AbortSignal.timeout(8000),
      });
      const next = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (!next) break;
      await res.body?.cancel();
      address = new URL(next, address).toString();
      res = null;
    }
    if (!res) return { outcome: "unsure", status: null };
    const type = res.headers.get("content-type") ?? "";
    await res.body?.cancel();
    return { outcome: classifyImageResponse(res.status, type), status: res.status };
  } catch {
    return { outcome: "unsure", status: null };
  }
}

/** Notes which images published lists and game pages show right now, one page of sources at a time. */
async function syncImageUses(startedAt: string): Promise<void> {
  for (let offset = 0; ; ) {
    const { data, error } = await supabaseAdmin.rpc("image_check_sources", { _limit: SOURCE_PAGE, _offset: offset });
    if (error) throw new Error(`image sources: ${error.message}`);
    if (!data?.length) break;
    const uses = new Map<string, ImageUse[]>();
    addImageUses(uses, data);
    const rows = [...uses].map(([url, pages]) => ({ url, uses: pages }));
    if (rows.length) {
      const saved = await supabaseAdmin.rpc("sync_image_uses", { _rows: rows as unknown as Json, _seen: startedAt });
      if (saved.error) throw new Error(`image list: ${saved.error.message}`);
    }
    offset += data.length;
  }
  // Images no page shows any more drop out of the report.
  const gone = await supabaseAdmin.from("image_checks").delete().lt("seen_at", startedAt);
  if (gone.error) throw new Error(`image cleanup: ${gone.error.message}`);
}

/**
 * Tests the images that have waited longest. The first call of a pass (no `since`) refreshes the list of
 * images and returns the server's own start time as `since`; a caller repeats the call with that value
 * until `remaining` reaches zero.
 */
export async function runImageCheck(since: string | null): Promise<ImageCheckProgress> {
  const startedMs = Date.now();
  const startedAt = new Date(startedMs).toISOString();
  const cutoff = since ?? startedAt;
  if (!since) {
    // Games that reached the directory from a list or a writer get their Steam pictures looked up here.
    await fillSteamArtwork(null, 300);
    await fillGameGenres(300);
    await fillPlayTags();
    await syncImageUses(startedAt);
  }

  const waiting = `checked_at.is.null,checked_at.lt."${cutoff}"`;
  const batch = await supabaseAdmin
    .from("image_checks")
    .select("url, failures, flagged, failing_since")
    .or(waiting)
    .order("checked_at", { ascending: true, nullsFirst: true })
    .order("url")
    .limit(IMAGES_PER_RUN);
  if (batch.error) throw new Error(`image queue: ${batch.error.message}`);

  const rows = batch.data ?? [];
  const results: Record<string, Json>[] = [];
  for (let i = 0; i < rows.length && Date.now() - startedMs < TIME_BUDGET_MS; i += AT_ONCE) {
    const slice = rows.slice(i, i + AT_ONCE);
    const probes = await Promise.all(slice.map((r) => probe(r.url)));
    slice.forEach((row, n) => {
      const p = probes[n];
      if (!p) return;
      results.push({ url: row.url, http_status: p.status, checked_at: new Date().toISOString(), ...nextImageState(row, p.outcome, startedAt) });
    });
  }
  if (results.length) {
    // Updates only images still in the list, so a check that overlaps another never brings a removed one back.
    const { error } = await supabaseAdmin.rpc("record_image_results", { _rows: results });
    if (error) throw new Error(`image results: ${error.message}`);
  }

  const count = () => supabaseAdmin.from("image_checks").select("url", { count: "exact", head: true });
  const [left, flagged, total] = await Promise.all([count().or(waiting), count().eq("flagged", true), count()]);
  const failed = left.error ?? flagged.error ?? total.error;
  if (failed) throw new Error(`image totals: ${failed.message}`);
  return { checked: results.length, remaining: left.count ?? 0, flagged: flagged.count ?? 0, total: total.count ?? 0, since: cutoff };
}
