import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { checkImagesNow } from "@/lib/image-check.functions";
import { imageProblemLabel } from "@/lib/image-check-rules";
import { imageHealthQuery } from "@/lib/writer";

const when = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
// A full pass is a handful of batches; this only stops a loop that never finishes.
const MAX_BATCHES = 60;

export function ImageHealth() {
  const qc = useQueryClient();
  const health = useQuery(imageHealthQuery());
  const check = useServerFn(checkImagesNow);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [failed, setFailed] = useState("");

  async function checkAll() {
    setFailed("");
    // The server names the start of the pass, so a wrong clock on this device cannot skew it.
    let since: string | undefined;
    let done = 0;
    setProgress({ done: 0, total: health.data?.total ?? 0 });
    try {
      for (let i = 0; i < MAX_BATCHES; i++) {
        const step = await check({ data: since ? { since } : {} });
        since = step.since;
        done += step.checked;
        setProgress({ done, total: done + step.remaining });
        if (step.remaining === 0 || step.checked === 0) break;
      }
    } catch {
      setFailed("The check stopped before finishing. Images tested so far are saved; try again in a moment.");
    } finally {
      setProgress(null);
      await qc.invalidateQueries({ queryKey: ["team", "images"] });
    }
  }

  const data = health.data;
  const running = progress !== null;

  return (
    <section aria-labelledby="image-health-heading" className="mt-12">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h2 id="image-health-heading" className="font-display text-2xl uppercase">
          Broken images
          {data && data.flagged > 0 && <span data-testid="broken-image-count" className="ml-3 rounded-sm bg-secondary px-2 py-1 align-middle font-sans text-xs font-bold text-secondary-foreground">{data.flagged} to fix</span>}
        </h2>
        <button type="button" onClick={checkAll} disabled={running || health.isPending} className="shrink-0 rounded-sm border border-border px-4 py-2 text-sm disabled:opacity-50">
          {running ? "Checking…" : "Check all images now"}
        </button>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Every game image on your published lists and game pages is tested automatically, a batch each hour. Readers see a gameode illustration in place of a broken image until it's fixed.
      </p>
      <p role="status" data-testid="image-check-status" className="mt-2 text-xs text-muted-foreground">
        {running
          ? `Checked ${progress.done} of ${progress.total} images…`
          : !data
            ? ""
            : data.total === 0
              ? "No images have been checked yet. The first check runs within the hour, or start one now."
              : `${data.total - data.waiting} of ${data.total} images checked${data.lastChecked ? `, most recently ${when.format(new Date(data.lastChecked))}` : ""}.${data.waiting ? ` ${data.waiting} still waiting for their first check.` : ""}`}
      </p>
      {(health.error || failed) && <p role="alert" className="mt-4 rounded-sm border border-destructive p-4 text-sm text-destructive">{failed || health.error?.message}</p>}
      {health.isPending ? (
        <p className="mt-4 rounded-sm border border-border p-4 text-muted-foreground">Loading image report…</p>
      ) : data && data.problems.length === 0 ? (
        <p className="mt-4 rounded-sm border border-border p-4 text-muted-foreground">{data.total - data.waiting > 0 ? "No broken images found." : "Nothing to report yet."}</p>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-sm border border-border">
          {(data?.problems ?? []).map((p) => (
            <li key={p.url} data-testid="broken-image" className="p-4">
              <p className="text-sm font-bold">{p.uses[0]?.game || "Untitled game"}</p>
              <p className="mt-1 text-xs text-secondary">{imageProblemLabel(p.result, p.http_status)}{p.failing_since ? ` · since ${when.format(new Date(p.failing_since))}` : ""}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Shown on:{" "}
                {p.uses.map((u, i) => (
                  <span key={`${u.source}:${u.slug}`}>
                    {i > 0 && ", "}
                    {u.source === "list" ? (
                      <Link to="/articles/$slug" params={{ slug: u.slug }} className="text-link underline visited:text-link-visited">{u.page}</Link>
                    ) : (
                      <Link to="/games/$slug" params={{ slug: u.slug }} className="text-link underline visited:text-link-visited">{u.page} (game page)</Link>
                    )}
                  </span>
                ))}
              </p>
              <p className="mt-2 break-all text-xs text-muted-foreground">
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="underline">{p.url}</a>
              </p>
            </li>
          ))}
        </ul>
      )}
      {data && data.flagged > data.problems.length && <p className="mt-2 text-xs text-muted-foreground">Showing the {data.problems.length} that have been broken longest, of {data.flagged}.</p>}
      {data && data.problems.length > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">To fix one, open its list in the editor and paste a working “Official store image URL” for that game, or correct its store link. It leaves this report at the next check.</p>
      )}
    </section>
  );
}
