import type { CSSProperties } from "react";
import { useHydrated } from "@tanstack/react-router";
import { isSnowSeason } from "@/lib/seasonal";

type Flake = { left: number; size: number; duration: number; delay: number; drift: number; opacity: number };

const FLAKES: readonly Flake[] = Array.from({ length: 38 }, (_, i) => ({
  left: ((i * 29 + 7) % 100) + ((i % 3) * 0.3),
  size: 2.5 + (i % 4) * 1.35,
  duration: 9 + (i % 7) * 2.2,
  delay: -((i * 1.73) % 18),
  drift: ((i % 2 === 0 ? 1 : -1) * (14 + (i % 5) * 9)),
  opacity: 0.25 + (i % 5) * 0.11,
}));

export function SeasonalSnow() {
  const hydrated = useHydrated();
  if (!hydrated || !isSnowSeason()) return null;

  return (
    <div aria-hidden="true" data-testid="seasonal-snow" className="snow-layer pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snow-flake"
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            "--snow-drift": `${f.drift}px`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}