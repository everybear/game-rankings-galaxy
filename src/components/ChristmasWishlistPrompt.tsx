import { Gift } from "lucide-react";
import { Link } from "@tanstack/react-router";

const action = "inline-flex min-h-11 shrink-0 items-center justify-center rounded-md bg-wishlist-green px-5 py-2 text-sm font-bold text-foreground transition-colors hover:bg-wishlist-green/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-wishlist-leaf";

/** The seasonal invitation to start a Christmas game wishlist: small and warm, with a cranberry ground and a holly-green gift and button. With onStart it opens the wishlist in place; without, it leads to the member's own page. */
export function ChristmasWishlistPrompt({ onStart, hasWishlist = false }: { onStart?: () => void; hasWishlist?: boolean }) {
  const label = hasWishlist ? "Open my wishlist" : "Start my wishlist";
  return (
    <div className="grid gap-3 wishlist-card p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:px-5">
      <Gift aria-hidden="true" className="size-7 text-wishlist-leaf max-sm:hidden" />
      <div className="min-w-0">
        <h3 className="font-display text-xl uppercase">Christmas game <span className="text-wishlist-red">wishlist</span></h3>
        <p className="mt-1 text-sm text-foreground/75">List the games you are hoping to unwrap, then send it to whoever is doing the shopping.</p>
      </div>
      {onStart
        ? <button type="button" onClick={onStart} className={action}>{label}</button>
        : <Link to="/me" hash="christmas-wishlist" className={action}>{label}</Link>}
    </div>
  );
}
