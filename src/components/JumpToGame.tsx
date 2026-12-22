import { useEffect, useState } from "react";
import { ListOrdered } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/** Phone-only shortcut that appears once the list's own index has scrolled away, so a reader can hop between games. */
export function JumpToGame({ indexId, items }: { indexId: string; items: { rank: number; title: string }[] }) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const index = document.getElementById(indexId);
    if (!index) return;
    const watcher = new IntersectionObserver(([entry]) => { if (entry) setShown(!entry.isIntersecting && entry.boundingClientRect.top < 0); });
    watcher.observe(index);
    return () => watcher.disconnect();
  }, [indexId]);
  function jump(rank: number) {
    setOpen(false);
    // Wait for the panel to close and release the page before moving it.
    setTimeout(() => {
      history.replaceState(history.state, "", `#game-${rank}`);
      document.getElementById(`game-${rank}`)?.scrollIntoView();
    }, 250);
  }
  if (!shown && !open) return null;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" className="jump-pill fixed right-4 z-30 inline-flex min-h-11 items-center gap-2 rounded-full border border-primary bg-background/95 px-4 text-xs font-bold uppercase tracking-widest text-foreground shadow-lg sm:hidden">
          <ListOrdered aria-hidden="true" className="size-4 text-primary" />Jump to a game
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[75dvh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl uppercase">Jump to a game</SheetTitle>
          <SheetDescription>{items.length} games in this list</SheetDescription>
        </SheetHeader>
        <ol className="mt-4 divide-y divide-border">
          {items.map((game) => (
            <li key={game.rank}>
              <a href={`#game-${game.rank}`} onClick={(e) => { e.preventDefault(); jump(game.rank); }} className="flex min-h-12 items-baseline gap-3 py-3 text-sm font-semibold text-foreground visited:text-foreground">
                <span className="shrink-0 font-display text-lg text-primary">{String(game.rank).padStart(2, "0")}</span>
                <span className="min-w-0 break-words">{game.title}</span>
              </a>
            </li>
          ))}
        </ol>
      </SheetContent>
    </Sheet>
  );
}
