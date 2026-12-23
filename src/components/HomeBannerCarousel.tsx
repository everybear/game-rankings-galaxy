import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChristmasHat } from "@/components/ChristmasHat";
import { SiteSearchForm } from "@/components/SiteSearchForm";
import { buttonClass } from "@/components/Community";

const controlClass = "inline-flex min-h-11 items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary";

type Slide = "wishlist" | "mood" | "profile";

export function HomeBannerCarousel({ showChristmasHat, showWishlist = false }: { showChristmasHat: boolean; showWishlist?: boolean }) {
  const [slide, setSlide] = useState(0);
  // In the wishlist season the Christmas banner leads; the other two follow in their usual order.
  const order: Slide[] = showWishlist ? ["wishlist", "mood", "profile"] : ["mood", "profile"];
  const count = order.length;
  const active = order[slide % count];
  const [playing, setPlaying] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!motion.matches);
    const onMotion = () => { if (motion.matches) setPlaying(false); };
    const onVisibility = () => setVisible(!document.hidden);
    onVisibility();
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!playing || hovered || focused || !visible) return;
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % count), 7000);
    return () => window.clearInterval(timer);
  }, [playing, hovered, focused, visible, count]);

  return (
    <div aria-label="Discover gameode" aria-roledescription="carousel" role="region"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div className="grid" aria-live={playing ? "off" : "polite"}>
        {showWishlist && <div aria-hidden={active !== "wishlist"} inert={active !== "wishlist"} className={`col-start-1 row-start-1 transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${active !== "wishlist" ? "pointer-events-none opacity-0" : "opacity-100"}`}>
          <p className="text-xs font-bold uppercase tracking-[.25em] text-wishlist-gold">Christmas is close. Get cozy and make your list.</p>
          <h1 className="mt-5 max-w-2xl font-display text-4xl uppercase leading-[1.08] sm:text-5xl md:text-7xl">Make your Christmas <span className="text-wishlist-red [text-shadow:0_1px_2px_var(--background),0_3px_12px_var(--background)]">game wishlist.</span></h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-foreground/85">Pick the games you are hoping to unwrap, put them in order, and share the list with whoever is doing the shopping. It is free and takes a minute.</p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-sm">
            <Link to="/me" hash="christmas-wishlist" className="inline-flex items-center justify-center rounded-full bg-wishlist-berry px-6 py-3 text-sm font-bold text-wishlist-icing shadow-md ring-1 ring-wishlist-gold/50 transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-wishlist-gold">Start my wishlist</Link>
            <Link to="/games" className="inline-flex min-h-11 items-center text-foreground underline decoration-wishlist-gold/70 underline-offset-4 hover:text-wishlist-gold">Browse games</Link>
          </div>
        </div>}
        <div aria-hidden={active !== "mood"} inert={active !== "mood"} className={`col-start-1 row-start-1 transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${active !== "mood" ? "pointer-events-none opacity-0" : "opacity-100"}`}>
          <p className="text-xs font-bold uppercase tracking-[.25em] text-primary">Lists of games. Ranked by gamers.</p>
          <h1 className="mt-5 max-w-2xl font-display text-4xl uppercase leading-[1.08] sm:text-5xl md:text-7xl">
            Whatever the{" "}<span className="whitespace-nowrap">moo<span className="relative inline-block">d
              {showChristmasHat && <ChristmasHat testId="banner-christmas-hat" className="bottom-[0.66em] left-[-0.12em] h-[0.84em] w-[1.1em] rotate-[24deg] drop-shadow-md" />}
            </span>,</span>{" "}<span className="text-primary">there's a game for it.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-foreground/85">A cozy night in, something tense, a game to share with a partner. Best-of lists from gamers who play too much. Join free to rate the picks as you read.</p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-sm">
            <Link to="/editorial" className={buttonClass}>Read the lists</Link>
            <Link to="/games" className="inline-flex min-h-11 items-center text-foreground underline decoration-primary/60 underline-offset-4 hover:text-primary">Browse games</Link>
          </div>
        </div>
        <div aria-hidden={active !== "profile"} inert={active !== "profile"} className={`col-start-1 row-start-1 transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${active !== "profile" ? "pointer-events-none opacity-0" : "opacity-100"}`}>
          <p className="text-xs font-bold uppercase tracking-[.25em] text-profile-pink">Free profile. Your own lists.</p>
          <h1 className="mt-5 max-w-2xl font-display text-4xl uppercase leading-[1.08] sm:text-5xl md:text-7xl">Make and share <span className="text-profile-pink [text-shadow:0_1px_2px_var(--background),0_3px_12px_var(--background)]">your ultimate game lists.</span></h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-foreground/85">Build your profile, sync your Steam library, create unlimited lists for other gamers to explore, heart your favorites, and unlock achievements.</p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-sm">
            <Link to="/auth" search={{ mode: "signup" }} className="inline-flex items-center justify-center rounded-sm bg-profile-pink px-5 py-3 text-sm font-bold text-background shadow-md ring-1 ring-background/70 transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-profile-pink">Create a free profile</Link>
            <Link to="/editorial" className="inline-flex min-h-11 items-center text-foreground underline decoration-profile-pink/60 underline-offset-4 hover:text-profile-pink">Read the lists</Link>
          </div>
        </div>
      </div>
      <div className="mt-6"><SiteSearchForm editorial /></div>
      <button type="button" aria-label={playing ? "Pause banner" : "Resume banner"} className={controlClass + " mt-1"} onClick={() => setPlaying((current) => !current)}>{playing ? "Pause" : "Resume"}</button>
    </div>
  );
}