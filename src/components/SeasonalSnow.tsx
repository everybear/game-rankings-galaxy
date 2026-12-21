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
            "--snow-opacity": f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          } as CSSProperties}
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

// Settled snow built from many overlapping round puffs, blurred together and
// dusted with fine grain so it reads as soft powder rather than a smooth shape.
type Puff = { x: number; y: number; r: number };

function puffs(count: number, phase: number, lift: number): Puff[] {
  return Array.from({ length: count }, (_, i) => {
    const x = (i / (count - 1)) * 104 - 2;
    const corner = ((x - 50) / 50) ** 2;
    const wave = Math.sin(i * 0.9 + phase) + 0.6 * Math.sin(i * 2.3 + phase * 1.7);
    return {
      x,
      y: 78 - lift - 12 * corner - 7 * wave,
      r: 15 + ((i * 7 + Math.round(phase * 10)) % 5) * 2.5,
    };
  });
}

const BACK_PUFFS = puffs(46, 2.1, 12);
const FRONT_PUFFS = puffs(58, 0.4, 0);

function SnowPile() {
  return (
    <svg data-testid="snow-pile" className="absolute inset-x-0 bottom-0 h-10 w-full overflow-visible sm:h-14">
      <defs>
        <filter id="snow-powder" x="-5%" y="-80%" width="110%" height="260%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2.4" result="soft" />
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
          <feColorMatrix
            in="noise"
            type="matrix"
            values="0 0 0 0 0.62  0 0 0 0 0.64  0 0 0 0 0.7  0 0 0 1.3 -0.5"
            result="grain"
          />
          <feComposite in="grain" in2="soft" operator="in" result="dust" />
          <feMerge>
            <feMergeNode in="soft" />
            <feMergeNode in="dust" />
          </feMerge>
        </filter>
      </defs>
      <g filter="url(#snow-powder)">
        <g fill="oklch(0.87 0.008 250)">
          {BACK_PUFFS.map((p, i) => (
            <circle key={i} cx={`${p.x}%`} cy={`${p.y}%`} r={p.r} />
          ))}
        </g>
        <g fill="oklch(0.975 0.004 90)">
          {FRONT_PUFFS.map((p, i) => (
            <circle key={i} cx={`${p.x}%`} cy={`${p.y}%`} r={p.r} />
          ))}
          <rect x="-2%" y="70%" width="104%" height="80%" />
        </g>
      </g>
    </svg>
  );
}
