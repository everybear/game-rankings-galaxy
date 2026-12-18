import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { addImageUses, classifyImageResponse, IMAGES_PER_RUN, nextImageState, type ImageCheckProgress, type ImageOutcome, type ImageUse } from "./image-check-rules";

const SOURCE_PAGE = 1000;
const WRITE_BATCH = 500;
// The server allows six outside requests at a time; more would only queue.
const AT_ONCE = 6;

async function probe(url: string): Promise<{ outcome: ImageOutcome; status: number | null }> {
  try {
    const res = await fetch(url, {
      headers: { accept: "image/avif,image/webp,image/*,*/*;q=0.8", "user-agent": "Mozilla/5.0 (compatible; gameode-image-check/1.0; +https://gameode.net)" },
      signal: AbortSignal.timeout(8000),
    });
    const type = res.headers.get("content-type") ?? "";
    await res.body?.cancel();
    return { outcome: classifyImageResponse(res.status, type), status: res.status };
  } catch {
    return { outcome: "unsure", status: null };
  }
}

/**
 * Tests the images that have waited longest. With `since`, only images not checked since then count,
 * so a caller can repeat the call until `remaining` reaches zero.
 */
export async function runImageCheck(since: string | null): Promise<ImageCheckProgress> {
  const startedAt = new Date().toISOString();

  // 1. Which images do published lists and game pages show right now?
  const uses = new Map<string, ImageUse[]>();
  for (let offset = 0; ; ) {
    const { data, error } = await supabaseAdmin.rpc("image_check_sources", { _limit: SOURCE_PAGE, _offset: offset });
    if (error) throw new Error(`image sources: ${error.message}`);
    if (!data?.length) break;
    addImageUses(uses, data);
    offset += data.length;
  }
  const current = [...uses].map(([url, pages]) => ({ url, uses: pages as unknown as NonNullable<Json>, seen_at: startedAt }));
  for (let i = 0; i < current.length; i += WRITE_BATCH) {
    const { error } = await supabaseAdmin.from("image_checks").upsert(current.slice(i, i + WRITE_BATCH), { onConflict: "url" });
    if (error) throw new Error(`image list: ${error.message}`);
  }
  // Images no page shows any more drop out of the report.
  const gone = await supabaseAdmin.from("image_checks").delete().lt("seen_at", startedAt);
  if (gone.error) throw new Error(`image cleanup: ${gone.error.message}`);

  // 2. Test the ones that have waited longest.
  const waiting = () => (since ? `checked_at.is.null,checked_at.lt."${since}"` : null);
  let due = supabaseAdmin.from("image_checks").select("url, failures, failing_since").order("checked_at", { ascending: true, nullsFirst: true }).order("url").limit(IMAGES_PER_RUN);
  const filter = waiting();
  if (filter) due = due.or(filter);
  const batch = await due;
  if (batch.error) throw new Error(`image queue: ${batch.error.message}`);

  const rows = batch.data ?? [];
  const results: { url: string; result: string; http_status: number | null; failures: number; flagged: boolean; failing_since: string | null; checked_at: string }[] = [];
  for (let i = 0; i < rows.length; i += AT_ONCE) {
    const slice = rows.slice(i, i + AT_ONCE);
    const probes = await Promise.all(slice.map((r) => probe(r.url)));
    slice.forEach((row, n) => {
      const p = probes[n];
      if (!p) return;
      results.push({ url: row.url, http_status: p.status, checked_at: new Date().toISOString(), ...nextImageState(row, p.outcome, startedAt) });
    });
  }
  if (results.length) {
    const { error } = await supabaseAdmin.from("image_checks").upsert(results, { onConflict: "url" });
    if (error) throw new Error(`image results: ${error.message}`);
  }

  // 3. Totals for the dashboard and for callers that repeat until done.
  const count = () => supabaseAdmin.from("image_checks").select("url", { count: "exact", head: true });
  const [left, flagged, total] = await Promise.all([filter ? count().or(filter) : count().is("checked_at", null), count().eq("flagged", true), count()]);
  const failed = left.error ?? flagged.error ?? total.error;
  if (failed) throw new Error(`image totals: ${failed.message}`);
  return { checked: results.length, remaining: left.count ?? 0, flagged: flagged.count ?? 0, total: total.count ?? 0 };
}
