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

// Few, large, faint flakes: the bigger a flake is, the fainter and slower it falls.
const FLAKES: readonly Flake[] = Array.from({ length: 16 }, (_, i) => {
  const step = i % 5;
  return {
    left: ((i * 37 + 4) % 94) + 1,
    size: 22 + step * 5,
    duration: 28 + step * 4 + (i % 3) * 3,
    delay: -((i * 5.3) % 48),
    drift: (i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 5),
    sway: (i % 2 === 0 ? 1 : -1) * (6 + (i % 3) * 3),
    swayDuration: 7 + (i % 4) * 1.2,
    swayDelay: -((i * 0.9) % 9),
    opacity: 0.5 - step * 0.045,
    variant: (i % 3) as 0 | 1 | 2,
  };
});

function SnowflakeGlyph({ variant }: { variant: 0 | 1 | 2 }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" className="size-full">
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
          className={i % 2 === 1 ? "snow-flake max-sm:hidden" : "snow-flake"}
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
      <SnowPile />
    </div>
  );
}

// A low drift along the bottom edge that the falling flakes disappear into.
function SnowPile() {
  return (
    <svg
      data-testid="snow-pile"
      viewBox="0 0 1200 60"
      preserveAspectRatio="none"
      className="snow-pile absolute inset-x-0 bottom-0 h-7 w-full sm:h-11"
    >
      <path
        fill="currentColor"
        opacity="0.45"
        d="M0 60V30C70 14 150 10 230 22C300 32 360 36 430 24C520 8 610 6 700 22C770 34 840 36 910 22C990 6 1090 8 1200 26V60Z"
      />
      <path
        fill="currentColor"
        d="M0 60V42C60 30 120 26 190 34C270 44 330 46 410 36C490 26 560 22 640 32C720 42 790 46 870 38C950 30 1020 24 1100 30C1140 33 1175 38 1200 42V60Z"
      />
    </svg>
  );
}
