import { Cookie } from "lucide-react";
import { Link } from "@tanstack/react-router";

const action = "inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-wishlist-berry px-6 py-3 text-sm font-bold text-wishlist-icing shadow-md transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-wishlist-gold";

/** The seasonal invitation to start a Christmas game wishlist. With onStart it opens the list editor in place; without, it leads to the member's own page. */
export function ChristmasWishlistPrompt({ onStart, hasWishlist = false }: { onStart?: () => void; hasWishlist?: boolean }) {
  const label = hasWishlist ? "Open my wishlist" : "Start my wishlist";
  return (
    <div className="grid gap-5 wishlist-card p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:p-7">
      <Cookie aria-hidden="true" className="size-10 text-wishlist-gold" />
      <div className="min-w-0">
        <h3 className="font-display text-2xl uppercase">Your Christmas <span className="text-wishlist-red">game wishlist</span></h3>
        <p className="mt-2 text-sm leading-relaxed text-wishlist-icing/80">Get cozy and list the games you are hoping to unwrap. Put them in order, then share the list from your profile with whoever is doing the shopping.</p>
      </div>
      {onStart
        ? <button type="button" onClick={onStart} className={action}>{label}</button>
        : <Link to="/me" hash="christmas-wishlist" className={action}>{label}</Link>}
    </div>
  );
}
