import { Trophy } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { achievements, type AchievementKey } from "@/lib/achievements";

/** A popup that shows the achievements a save just earned, so nobody has to find them in the profile thread. */
export function AchievementPopup({ earned, onClose }: { earned: readonly AchievementKey[]; onClose: () => void }) {
  // The wishlist achievement keeps the wishlist's festive card; everything else gets the site's neon frame.
  const festive = earned.includes("wishlist_ready");
  return (
    <Dialog open={earned.length > 0} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent data-testid="achievement-popup" className="w-[calc(100%-2rem)] max-w-md border-0 bg-transparent p-0 shadow-none">
        <div className={festive ? "wishlist-card p-6" : "rounded-sm neon-frame p-6"}>
          <DialogTitle className="flex items-center gap-3 pr-8 font-display text-base font-normal uppercase tracking-widest">
            <Trophy aria-hidden="true" className={`size-6 shrink-0 ${festive ? "text-wishlist-leaf" : "text-primary"}`} />
            {earned.length === 1 ? "Achievement unlocked" : `${earned.length} achievements unlocked`}
          </DialogTitle>
          <DialogDescription className="sr-only">You just earned this by saving your list.</DialogDescription>
          <ul className="mt-5 space-y-5">
            {earned.map((key) => (
              <li key={key}>
                <p className={`text-[10px] font-bold uppercase tracking-[.2em] ${festive ? "text-wishlist-leaf" : "text-secondary"}`}>{achievements[key].kicker}</p>
                <p className={`mt-1 font-display text-3xl uppercase leading-tight ${key === "wishlist_ready" ? "text-wishlist-red" : ""}`}>{achievements[key].title}</p>
                <p className="mt-2 text-sm leading-relaxed text-foreground/80">{achievements[key].message}</p>
              </li>
            ))}
          </ul>
          <DialogClose className={`mt-6 inline-flex min-h-11 items-center justify-center rounded-md px-6 py-2 text-sm font-bold transition-colors ${festive ? "bg-wishlist-green text-foreground hover:bg-wishlist-green/85" : "bg-primary text-primary-foreground hover:bg-primary/85"}`}>Nice</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
