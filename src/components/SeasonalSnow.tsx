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
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-full"
    >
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

  // Nothing here is "fixed": phone browsers stop fixed layers at the edge of a floating bottom search bar,
  // while page content carries on underneath it. A sticky row inside the page behaves like page content.
  return (
    <div aria-hidden="true" className="snow-scene pointer-events-none absolute inset-0 z-40">
      <div className="sticky top-0 h-0">
        <div data-testid="seasonal-snow" className="snow-layer absolute inset-x-0 top-0 h-lvh overflow-hidden">
          {FLAKES.map((f, i) => (
            <span
              key={i}
              className={i % 2 === 1 ? "snow-flake max-sm:hidden" : "snow-flake"}
              style={
                {
                  left: `${f.left}%`,
                  width: `${f.size}px`,
                  height: `${f.size}px`,
                  "--snow-opacity": f.opacity,
                  animationDuration: `${f.duration}s`,
                  animationDelay: `${f.delay}s`,
                } as CSSProperties
              }
            >
              <span
                className="snow-flake-sway"
                style={
                  {
                    animationDuration: `${f.swayDuration}s`,
                    animationDelay: `${f.swayDelay}s`,
                    "--snow-drift": `${f.drift}px`,
                    "--snow-drift-start": `${-f.drift}px`,
                    "--snow-sway": `${f.sway}deg`,
                    "--snow-sway-start": `${-f.sway}deg`,
                  } as CSSProperties
                }
              >
                <SnowflakeGlyph variant={f.variant} />
              </span>
            </span>
          ))}
        </div>
        <SnowPile />
      </div>
    </div>
  );
}

// Cartoon snowdrifts: solid rolling mounds with crisp edges, a shaded drift
// behind a bright one. No blur or grain, which read as cloud or mist.
type Point = readonly [x: number, y: number];

const PILE_WIDTH = 1600;
const PILE_HEIGHT = 100;

// Alternating crests and dips of uneven width and height (y grows downward).
const BACK_DRIFT: readonly Point[] = [
  [-60, 22],
  [80, 0],
  [230, 42],
  [350, 10],
  [520, 46],
  [650, 0],
  [810, 44],
  [940, 18],
  [1090, 48],
  [1240, 0],
  [1390, 42],
  [1510, 4],
  [1660, 28],
];
const FRONT_DRIFT: readonly Point[] = [
  [-60, 40],
  [60, 60],
  [200, 14],
  [350, 60],
  [470, 32],
  [600, 60],
  [760, 10],
  [920, 60],
  [1040, 34],
  [1170, 60],
  [1320, 12],
  [1460, 60],
  [1570, 30],
  [1660, 48],
];
// Short curved creases that give the front drift its hand-drawn mounds.
const CREASES = [
  "M140 62 Q200 46 268 60",
  "M700 60 Q762 44 826 59",
  "M1262 61 Q1322 45 1384 60",
  "M436 72 Q472 63 510 71",
  "M1006 74 Q1040 65 1078 73",
] as const;

// A smooth closed shape whose top edge rolls through the given points.
function driftPath(points: readonly Point[]): string {
  const first = points[0];
  if (!first) return "";
  let d = `M${first[0]} ${PILE_HEIGHT + 4} L${first[0]} ${first[1]}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const point = points[i];
    const next = points[i + 1];
    if (!point || !next) continue;
    d += ` Q${point[0]} ${point[1]} ${(point[0] + next[0]) / 2} ${(point[1] + next[1]) / 2}`;
  }
  const last = points[points.length - 1] ?? first;
  return `${d} L${last[0]} ${last[1]} L${last[0]} ${PILE_HEIGHT + 4} Z`;
}

const BACK_PATH = driftPath(BACK_DRIFT);
const FRONT_PATH = driftPath(FRONT_DRIFT);

function SnowPile() {
  return (
    <div data-testid="snow-pile" className="snow-pile h-12 sm:h-[4.5rem]">
      {/* Solid snow carrying on below the ridge: it fills the strip under a floating bottom search bar. */}
      <div className="absolute inset-x-0 top-full h-48 bg-(--snow-drift)" />
      <svg
        viewBox={`0 0 ${PILE_WIDTH} ${PILE_HEIGHT}`}
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full overflow-visible"
      >
        <path d={BACK_PATH} fill="var(--snow-drift-shade)" />
        <path d={FRONT_PATH} fill="var(--snow-drift)" />
        <g fill="none" stroke="var(--snow-drift-shade)" strokeWidth="2.5" strokeLinecap="round">
          {CREASES.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </svg>
    </div>
  );
}
