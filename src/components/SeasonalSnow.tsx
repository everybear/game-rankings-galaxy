import type { CSSProperties } from "react";
import { useHydrated } from "@tanstack/react-router";
import { isSnowSeason } from "@/lib/seasonal";

type Flake = {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  sway: number;
  swayDuration: number;
  swayDelay: number;
  opacity: number;
  variant: 0 | 1 | 2;
};

const ANGLES = [0, 60, 120, 180, 240, 300] as const;

const FLAKES: readonly Flake[] = Array.from({ length: 34 }, (_, i) => ({
  left: ((i * 29 + 5) % 98) + ((i % 3) * 0.4),
  size: 8 + (i % 5) * 2,
  duration: 18 + (i % 7) * 3.2,
  delay: -((i * 3.17) % 36),
  drift: (i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 5),
  sway: (i % 2 === 0 ? 1 : -1) * (8 + (i % 4) * 4),
  swayDuration: 4.8 + (i % 5) * 0.9,
  swayDelay: -((i * 0.73) % 7),
  opacity: 0.2 + (i % 5) * 0.055,
  variant: (i % 3) as 0 | 1 | 2,
}));

function SnowflakeGlyph({ variant }: { variant: 0 | 1 | 2 }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" className="size-full">
      {ANGLES.map((angle) => (
        <g key={angle} transform={`rotate(${angle} 12 12)`}>
          <line x1="12" y1="12" x2="12" y2="2" />
          {variant === 0 && (
            <>
              <path d="M9.6 5.2L12 7.4L14.4 5.2" />
              <path d="M10.4 8.7L12 10.1L13.6 8.7" />
            </>
          )}
          {variant === 1 && (
            <>
              <path d="M9.5 4.8L12 7.2L14.5 4.8" />
              <line x1="10.2" y1="9.4" x2="13.8" y2="9.4" />
            </>
          )}
          {variant === 2 && (
            <>
              <path d="M9.8 6L12 8.2L14.2 6" />
              <path d="M10.7 3.4L12 4.7L13.3 3.4" />
            </>
          )}
        </g>
      ))}
      {variant !== 0 && <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />}
    </svg>
  );
}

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
          }}
        >
          <span
            className="snow-flake-sway"
            style={{
              animationDuration: `${f.swayDuration}s`,
              animationDelay: `${f.swayDelay}s`,
              "--snow-drift": `${f.drift}px`,
              "--snow-drift-start": `${-f.drift}px`,
              "--snow-sway": `${f.sway}deg`,
              "--snow-sway-start": `${-f.sway}deg`,
            } as CSSProperties}
          >
            <SnowflakeGlyph variant={f.variant} />
          </span>
        </span>
      ))}
    </div>
  );
}