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

// The bigger a flake is, the fainter and slower it falls.
const FLAKES: readonly Flake[] = Array.from({ length: 30 }, (_, i) => {
  const step = i % 5;
  return {
    left: ((i * 37 + 4) % 94) + 1,
    size: 16 + step * 5,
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

// Uneven heaps of settled snow: lumpy, deeper in the corners, lit from above.
function drift(lift: number, phase: number) {
  const points: [number, number][] = [];
  for (let x = -40; x <= 1240; x += 32) {
    const corner = ((x - 600) / 600) ** 2;
    const height =
      lift +
      30 * corner +
      13 * Math.sin(x * 0.013 + phase) +
      8 * Math.sin(x * 0.041 + phase * 2.3) +
      4 * Math.sin(x * 0.107 + phase * 4.1);
    points.push([x, 100 - height]);
  }
  let d = `M-40 100L-40 ${(points[0]?.[1] ?? 60).toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const next = points[i];
    if (!prev || !next) continue;
    d += `Q${prev[0]} ${prev[1].toFixed(1)} ${(prev[0] + next[0]) / 2} ${((prev[1] + next[1]) / 2).toFixed(1)}`;
  }
  return `${d}L1240 100Z`;
}

const BACK_DRIFT = drift(46, 2.1);
const FRONT_DRIFT = drift(34, 0.4);

function SnowPile() {
  return (
    <svg
      data-testid="snow-pile"
      viewBox="0 0 1200 100"
      preserveAspectRatio="none"
      className="snow-pile absolute inset-x-0 bottom-0 h-9 w-full sm:h-14"
    >
      <defs>
        <linearGradient id="snow-pile-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="oklch(0.99 0.004 250)" />
          <stop offset="0.45" stopColor="oklch(0.94 0.012 250)" />
          <stop offset="1" stopColor="oklch(0.84 0.03 255)" />
        </linearGradient>
      </defs>
      <path d={BACK_DRIFT} fill="oklch(0.8 0.035 255)" />
      <path d={FRONT_DRIFT} fill="url(#snow-pile-front)" />
    </svg>
  );
}
