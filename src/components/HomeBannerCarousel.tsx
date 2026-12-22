import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { ChristmasHat } from "@/components/ChristmasHat";
import { SiteSearchForm } from "@/components/SiteSearchForm";
import { buttonClass } from "@/components/Community";

const controlClass = "inline-flex size-11 items-center justify-center rounded-sm border border-border bg-background/70 text-foreground transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary";

export function HomeBannerCarousel({ showChristmasHat }: { showChristmasHat: boolean }) {
  const [slide, setSlide] = useState(0);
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
    const timer = window.setInterval(() => setSlide((current) => 1 - current), 7000);
    return () => window.clearInterval(timer);
  }, [playing, hovered, focused, visible]);

  function choose(next: number) {
    setSlide(next);
    setPlaying(false);
  }

  return (
    <div aria-label="Discover gameode" aria-roledescription="carousel" role="region"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div className="grid" aria-live={playing ? "off" : "polite"}>
        <div aria-hidden={slide !== 0} inert={slide !== 0} className={`col-start-1 row-start-1 ${slide !== 0 ? "invisible" : "visible"}`}>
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
        <div aria-hidden={slide !== 1} inert={slide !== 1} className={`col-start-1 row-start-1 ${slide !== 1 ? "invisible" : "visible"}`}>
          <p className="text-xs font-bold uppercase tracking-[.25em] text-secondary">Free profile. Your own lists.</p>
          <h1 className="mt-5 max-w-2xl font-display text-4xl uppercase leading-[1.08] sm:text-5xl md:text-7xl">Build your profile.<br /><span className="text-primary">Make your own game lists.</span></h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-foreground/85">Heart your favorite games and Best-of lists, create as many game lists as you want, unlock achievements, and bring in your Steam library.</p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-sm">
            <Link to="/auth" search={{ mode: "signup" }} className={buttonClass}>Create a free profile</Link>
            <Link to="/editorial" className="inline-flex min-h-11 items-center text-foreground underline decoration-primary/60 underline-offset-4 hover:text-primary">Read the lists</Link>
          </div>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-2" aria-label="Banner controls">
        <button type="button" aria-label="Previous slide" className={controlClass} onClick={() => choose(1 - slide)}><ChevronLeft size={18} /></button>
        <button type="button" aria-label="Show game discovery" aria-pressed={slide === 0} className={controlClass} onClick={() => choose(0)}><span className={`size-2 rounded-full ${slide === 0 ? "bg-primary" : "bg-muted-foreground"}`} /></button>
        <button type="button" aria-label="Show profiles and game lists" aria-pressed={slide === 1} className={controlClass} onClick={() => choose(1)}><span className={`size-2 rounded-full ${slide === 1 ? "bg-primary" : "bg-muted-foreground"}`} /></button>
        <button type="button" aria-label="Next slide" className={controlClass} onClick={() => choose(1 - slide)}><ChevronRight size={18} /></button>
        <button type="button" aria-label={playing ? "Pause banner" : "Play banner"} className={controlClass + " ml-2"} onClick={() => setPlaying((current) => !current)}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
      </div>
      <div className="mt-6"><SiteSearchForm editorial /></div>
    </div>
  );
}