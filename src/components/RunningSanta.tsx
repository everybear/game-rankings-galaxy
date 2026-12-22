import { useEffect, useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { Pause, Play, X } from "lucide-react";
import { isChristmasHatSeason } from "@/lib/seasonal";
import santaArt from "@/assets/santa-torso.webp.asset.json";

function SantaLeg({ back = false }: { back?: boolean }) {
  return <g transform={`translate(${back ? 218 : 274} 308)`}>
    <g className={`santa-part santa-thigh ${back ? "santa-back-leg" : ""}`}>
      <path d="M0 0 L0 50" stroke={back ? "var(--holiday-red-deep)" : "var(--holiday-red)"} strokeWidth="35" strokeLinecap="round" />
      <g transform="translate(0 48)"><g className={`santa-part santa-calf ${back ? "santa-back-leg" : ""}`}>
        <path d="M0 0 L0 43" stroke={back ? "var(--holiday-red-deep)" : "var(--holiday-red)"} strokeWidth="32" strokeLinecap="round" />
        <path d="M-18 37 Q0 33 18 37 L18 54 Q0 59 -18 54 Z" fill="var(--holiday-trim)" />
        <path d="M-16 54 L16 54 L18 70 Q36 67 43 75 Q46 86 34 89 L-17 89 Q-22 77 -16 54 Z" fill="var(--santa-boot)" stroke="var(--santa-outline)" strokeWidth="2" />
        <path d="M-16 85 Q9 89 37 85" fill="none" stroke="var(--santa-sole)" strokeWidth="3" />
      </g></g>
    </g>
  </g>;
}

export function RunningSanta() {
  const hydrated = useHydrated();
  const [playing, setPlaying] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlaying(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  if (!hydrated || dismissed || !isChristmasHatSeason()) return null;
  return (
    <aside aria-label="Santa's winter picks" className="santa-scene pointer-events-none fixed inset-x-0 bottom-10 z-40 h-40 sm:bottom-14 sm:h-48" data-playing={playing}>
      <Link to="/topics/$slug" params={{ slug: "winter-games" }} search={{}}
        aria-label="Explore winter game lists with Santa" title="Santa's winter picks"
        className="santa-runner pointer-events-auto absolute bottom-0 left-4 block focus-visible:outline-2 focus-visible:outline-primary"
        data-testid="running-santa">
        <svg aria-hidden="true" viewBox="0 0 400 512" className="santa-part santa-sprite block">
          <SantaLeg back /><SantaLeg />
          <image href={santaArt.url} width="400" height="512" />
        </svg>
      </Link>
      <div className="pointer-events-auto absolute bottom-0 right-3 flex rounded-sm border border-border bg-background/90 text-muted-foreground">
        <button type="button" aria-label={playing ? "Pause Santa" : "Resume Santa"} onClick={() => setPlaying(!playing)} className="flex size-11 items-center justify-center hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button type="button" aria-label="Hide Santa" onClick={() => setDismissed(true)} className="flex size-11 items-center justify-center hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"><X size={16} /></button>
      </div>
    </aside>
  );
}