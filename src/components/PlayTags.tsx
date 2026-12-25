import { playTagLabels } from "@/lib/play-tags";

/** How a game is played (solo, co-op, cross-play, controller), from its official store page. */
export function PlayTags({ tags, className = "" }: { tags: readonly string[] | null | undefined; className?: string }) {
  const shown = playTagLabels(tags);
  if (!shown.length) return null;
  return (
    <ul aria-label="How you play" data-testid="play-tags" className={`flex flex-wrap gap-2 ${className}`}>
      {shown.map((label) => (
        <li key={label} className="rounded-sm border border-border bg-card/60 px-2 py-1 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{label}</li>
      ))}
    </ul>
  );
}
