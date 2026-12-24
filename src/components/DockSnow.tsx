import { useEffect, useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { isSnowSeason } from "@/lib/seasonal";

/** How far the snow stands above the bar's top edge, and how far it drips down over it. */
const RISE = 16;
const HANG = 13;

// A steady pseudo-random number in 0..1 for a given bump, so the snow has the same shape on every visit.
function rand(i: number, salt: number): number {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/** The snow's outline for a bar `width` wide with fully rounded ends of `radius`: rolling mounds on top, soft bulges and drips underneath. Mirrors the phone app's snow. */
export function dockSnowPath(width: number, radius: number): string {
  const x0 = 10;
  const x1 = width - x0;
  const edge = (x: number) => {
    const d = Math.min(x, width - x);
    if (d >= radius) return RISE;
    return RISE + radius - Math.sqrt(Math.max(0, radius * radius - (radius - d) * (radius - d)));
  };
  const taper = (x: number) => Math.max(0.45, Math.min(1, Math.min(x - x0, x1 - x) / 40));
  const mounds = Math.max(3, Math.round((x1 - x0) / 36));
  const top = Array.from({ length: mounds + 1 }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / mounds;
    const lift = i % 2 === 0 ? 3 + rand(i, 7) * 3 : 9 + rand(i, 8) * 6;
    return [x, edge(x) - lift * taper(x)] as const;
  });
  const first = top[0] ?? [x0, RISE];
  const last = top[top.length - 1] ?? [x1, RISE];
  let d = `M${x0 + 5} ${edge(x0) + 4} Q${x0 - 3} ${edge(x0) + 2} ${first[0]} ${first[1]}`;
  for (let i = 1; i < top.length - 1; i += 1) {
    const point = top[i];
    const next = top[i + 1];
    if (!point || !next) continue;
    d += ` Q${point[0]} ${point[1]} ${(point[0] + next[0]) / 2} ${(point[1] + next[1]) / 2}`;
  }
  d += ` L${x1} ${last[1]} Q${x1 + 3} ${edge(x1) + 2} ${x1 - 5} ${edge(x1) + 4}`;
  // Back along the underside as one row of uneven bulges, so no stretch runs straight; every third one hangs like a drip.
  let x = x1 - 5;
  let i = 0;
  while (x > x0 + 5) {
    const next = Math.max(x0 + 5, x - (13 + rand(i, 11) * 13));
    const to = next - (x0 + 5) < 9 ? x0 + 5 : next;
    const mid = (x + to) / 2;
    const depth = (i % 3 === 1 ? 7 + rand(i, 13) * (HANG - 8) : 3 + rand(i, 12) * 3) * taper(mid);
    d += ` Q${mid} ${edge(mid) + 4 + depth * 2} ${to} ${edge(to) + 4}`;
    x = to;
    i += 1;
  }
  return `${d} Z`;
}

/** Winter snow resting on the phone bar and dripping over its top edge. Place it inside the bar, which must be positioned. */
export function DockSnow({ radius }: { radius: number }) {
  const hydrated = useHydrated();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const shown = hydrated && isSnowSeason();
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setWidth(el.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [shown]);
  if (!shown) return null;
  return (
    <div ref={box} aria-hidden="true" data-testid="dock-snow" className="pointer-events-none absolute inset-x-0" style={{ top: -RISE, height: RISE + HANG + 2 }}>
      {width >= 80 && (
        <svg width={width} height={RISE + HANG + 2} className="block overflow-visible">
          <path d={dockSnowPath(width, radius)} fill="var(--snow-drift)" stroke="var(--snow-drift-shade)" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}
