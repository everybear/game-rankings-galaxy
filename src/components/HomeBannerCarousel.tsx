import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChristmasHat } from "@/components/ChristmasHat";
import { SiteSearchForm } from "@/components/SiteSearchForm";
import { buttonClass } from "@/components/Community";

const controlClass = "inline-flex min-h-11 items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary";

const bulbColors = ["var(--wishlist-red)", "var(--wishlist-light)", "var(--wishlist-leaf)"];

// Where each bulb sits on the string: x, y, the angle it fell at, and whether it flickers.
const bulbs: [number, number, number, boolean][] = [
  [-7, 38, 80, false], [20, 12, -20, true], [50, 17, 30, false], [84, 12, -160, false], [116, 8, 15, true], [148, 13, -40, false], [178, 38, 5, true], [212, 12, 35, false],
  [244, 15, -150, true], [274, 16, -10, false], [304, 11, 25, false], [338, 9, -30, true], [372, 14, 160, false], [401, 44, -70, true], [404, 82, 10, false],
];

/** A string of Christmas lights lying on top of a word as if someone dropped it there: slack along the top of the letters, one dip into a gap, and both ends hanging over the sides. A few bulbs flicker. Decoration only. */
function LetterLights() {
  const wire = "M-6 58 C-10 34, -4 14, 14 12 S60 20, 86 12 S130 6, 150 14 C164 22, 170 40, 182 38 C194 36, 196 16, 214 12 S270 18, 300 11 S350 8, 372 14 C392 18, 404 30, 400 52 C398 66, 408 74, 404 86";
  return (
    <svg data-testid="banner-letter-lights" aria-hidden="true" viewBox="0 0 400 108" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible">
      <path d={wire} fill="none" stroke="var(--background)" strokeOpacity=".75" strokeWidth="6" strokeLinecap="round" />
      <path d={wire} fill="none" stroke="var(--wishlist-green)" strokeWidth="3" strokeLinecap="round" />
      {bulbs.map(([cx, cy, turn, flickers], i) => {
        const color = bulbColors[i % 3];
        const delay = { animationDelay: `${(i * 0.37) % 2.4}s` };
        return (
          <g key={i} transform={`rotate(${turn} ${cx} ${cy})`}>
            <rect x={cx - 2.5} y={cy - 1} width="5" height="5" rx="1" fill="var(--wishlist-green)" />
            <ellipse cx={cx} cy={cy + 10} rx="5.5" ry="7.5" fill={color} stroke="var(--background)" strokeOpacity=".7" strokeWidth="1.5" className={flickers ? "bulb-flicker" : undefined} style={{ filter: `drop-shadow(0 0 5px ${color})`, ...(flickers ? delay : {}) }} />
            {flickers && <path data-testid="bulb-sparkle" d={`M${cx} ${cy + 1} l2 7 7 2 -7 2 -2 7 -2 -7 -7 -2 7 -2z`} fill="var(--foreground)" className="bulb-sparkle" style={delay} />}
          </g>
        );
      })}
    </svg>
  );
}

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
          <p className="text-xs font-bold uppercase tracking-[.25em] text-wishlist-red">Christmas is close. Get cozy and make your list.</p>
          <h1 className="mt-5 max-w-2xl font-display text-4xl uppercase leading-[1.08] sm:text-5xl md:text-7xl">Make your <span className="relative inline-block">Christmas<LetterLights /></span> <span className="text-wishlist-red [text-shadow:0_1px_2px_var(--background),0_3px_12px_var(--background)]">game wishlist.</span></h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-foreground/85">Pick the games you are hoping to unwrap, put them in order, and share the list with whoever is doing the shopping. It is free and takes a minute.</p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-sm">
            <Link to="/me" hash="christmas-wishlist" className="inline-flex items-center justify-center rounded-md bg-wishlist-berry px-6 py-3 text-sm font-bold text-foreground transition-colors hover:bg-wishlist-berry/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-wishlist-red">Start my wishlist</Link>
            <Link to="/games" className="inline-flex min-h-11 items-center text-foreground underline decoration-wishlist-red/70 underline-offset-4 hover:text-wishlist-red">Browse games</Link>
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