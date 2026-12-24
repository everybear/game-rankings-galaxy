import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { Pause, Play, X } from "lucide-react";
import { isSantaSeason } from "@/lib/seasonal";
import { hasAllSantaAchievements, santaLadder, saveSantaShot, startSantaRun } from "@/lib/achievements";
import santaArt from "@/assets/santa-torso.webp.asset.json";

// Short, stubby legs: one chunky piece each, so a quick scurry reads as a round Santa hurrying, not a sprinter.
function SantaLeg({ back = false }: { back?: boolean }) {
  const red = back ? "var(--holiday-red-deep)" : "var(--holiday-red)";
  return <g transform={`translate(${back ? 196 : 250} 304)`}>
    <g className={`santa-part santa-leg ${back ? "santa-back-leg" : ""}`}>
      <path d="M0 0 L0 30" stroke={red} strokeWidth="50" strokeLinecap="round" />
      <path d="M-27 28 Q0 22 27 28 L27 46 Q0 52 -27 46 Z" fill="var(--holiday-trim)" stroke="var(--holiday-trim-shade)" strokeWidth="1.5" />
      <path d="M-24 46 L22 46 Q26 54 40 56 Q58 60 56 74 Q54 82 40 82 L-18 82 Q-30 82 -28 66 Z" fill="var(--santa-boot)" stroke="var(--santa-outline)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M-24 77 Q14 81 52 77" fill="none" stroke="var(--santa-sole)" strokeWidth="4" strokeLinecap="round" />
    </g>
  </g>;
}

// Snow kicked up behind the boots and a little mound he plows through.
function KickedSnow() {
  const puffs = [
    { x: 172, y: 348, r: 22, delay: 0 }, { x: 190, y: 354, r: 16, delay: -0.19 }, { x: 160, y: 356, r: 13, delay: -0.37 },
    { x: 180, y: 342, r: 8, delay: -0.09 }, { x: 200, y: 350, r: 7, delay: -0.28 }, { x: 164, y: 346, r: 6, delay: -0.46 },
  ];
  return <g className="santa-kicked-snow">
    {puffs.map((p) => <g key={p.delay} transform={`translate(${p.x} ${p.y})`}>
      <circle r={p.r} className="santa-part santa-puff" style={{ animationDelay: `${p.delay}s` }} fill="var(--snow-drift)" stroke="var(--santa-snow-edge)" strokeWidth="2.5" />
    </g>)}
    <path className="santa-part santa-mound" d="M112 412 Q136 344 178 350 Q204 328 238 344 Q268 326 298 344 Q332 342 348 410 Q322 424 292 411 Q262 425 230 411 Q198 425 168 411 Q138 423 112 410 Z" fill="var(--snow-drift)" stroke="var(--santa-snow-edge)" strokeWidth="2" strokeLinejoin="round" />
  </g>;
}

/** How long Santa takes to topple before the winter lists open; matches the santa-fall animation. */
const FALL_MS = 1150;
/** While the visitor aims at Santa he keeps running, at this fraction of his normal speed. */
export const AIM_SPEED = 0.25;
const SANTA_HIT_KEY = "gameode:santa-hit";
let shotFallback = 0;
type SantaOutcome = "hit" | "again" | "third";

/** How many times this browser has shot Santa so far. */
function santaShots(): number {
  try {
    const saved = Number.parseInt(window.localStorage.getItem(SANTA_HIT_KEY) ?? "0", 10);
    return Number.isFinite(saved) && saved > 0 ? saved : 0;
  } catch {
    return shotFallback;
  }
}

/** The message a shot earns: first hit, second hit, then the third-hit message from there on. */
const outcomeFor = (shot: number): SantaOutcome => shot <= 1 ? "hit" : shot === 2 ? "again" : "third";

function recordSantaShot(): SantaOutcome {
  const shot = santaShots() + 1;
  shotFallback = shot;
  try {
    window.localStorage.setItem(SANTA_HIT_KEY, String(shot));
  } catch {
    // Private browsing: the in-memory count above still tells shots apart on this visit.
  }
  void saveSantaShot();
  return outcomeFor(shot);
}

export function RunningSanta() {
  const hydrated = useHydrated();
  const [playing, setPlaying] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [hit, setHit] = useState(false);
  const [aiming, setAiming] = useState(false);
  const [shots, setShots] = useState(0);
  const [allEarned, setAllEarned] = useState(false);
  const [checked, setChecked] = useState(false);
  const scene = useRef<HTMLElement>(null);
  // Slow motion changes the speed of the running animations in place, so Santa never jumps position.
  useEffect(() => {
    const rate = aiming ? AIM_SPEED : 1;
    for (const animation of scene.current?.getAnimations({ subtree: true }) ?? []) {
      const name = animation instanceof CSSAnimation ? animation.animationName : "";
      if (name.startsWith("santa-") && name !== "santa-fall") animation.playbackRate = rate;
    }
  }, [aiming, hit, playing]);
  const navigate = useNavigate();
  const fallTimer = useRef<number | undefined>(undefined);
  const touch = useRef<{ id: number; x: number; y: number; cancelled: boolean } | null>(null);
  const suppressTouchClick = useRef(false);
  useEffect(() => () => window.clearTimeout(fallTimer.current), []);
  // Check whether all three Santa achievements are already earned before showing him; otherwise register the run.
  useEffect(() => {
    if (!hydrated || !isSantaSeason(new Date())) return;
    const localShots = santaShots();
    setShots(localShots);
    if (localShots >= santaLadder.length) {
      setAllEarned(true);
      setChecked(true);
      return;
    }
    let cancelled = false;
    void hasAllSantaAchievements().then((done) => {
      if (cancelled) return;
      setAllEarned(done);
      setChecked(true);
      if (!done) void startSantaRun();
    });
    return () => { cancelled = true; };
  }, [hydrated]);
  const fireShot = () => {
    const outcome = recordSantaShot();
    const nextShots = santaShots();
    setShots(nextShots);
    if (nextShots >= santaLadder.length) setAllEarned(true);
    setAiming(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void navigate({ to: "/topics/$slug", params: { slug: "winter-games" }, search: { santa: outcome } });
      return;
    }
    setHit(true);
    fallTimer.current = window.setTimeout(() => {
      void navigate({ to: "/topics/$slug", params: { slug: "winter-games" }, search: { santa: outcome } }).finally(() => setHit(false));
    }, FALL_MS);
  };
  const beginTouch = (event: PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType === "mouse") { suppressTouchClick.current = false; return; }
    if (!event.isPrimary || hit) return;
    event.preventDefault();
    suppressTouchClick.current = true;
    touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY, cancelled: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    setAiming(true);
  };
  const moveTouch = (event: PointerEvent<HTMLAnchorElement>) => {
    const active = touch.current;
    if (!active || active.id !== event.pointerId) return;
    // Capture keeps aiming stable as Santa runs beneath a stationary finger.
    if (Math.hypot(event.clientX - active.x, event.clientY - active.y) > 24) {
      active.cancelled = true;
      setAiming(false);
    }
  };
  const endTouch = (event: PointerEvent<HTMLAnchorElement>) => {
    const active = touch.current;
    if (!active || active.id !== event.pointerId) return;
    event.preventDefault();
    touch.current = null;
    setAiming(false);
    if (!active.cancelled && !hit) fireShot();
  };
  const cancelTouch = () => { touch.current = null; setAiming(false); };
  // A shot (click) knocks Santa over first, then opens the winter lists. Without motion, or for
  // "open in new tab" clicks, the link behaves like any other link.
  const shoot = (event: MouseEvent<HTMLAnchorElement>) => {
    if (suppressTouchClick.current && event.detail !== 0) return event.preventDefault();
    if (hit) return event.preventDefault();
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      recordSantaShot();
      const nextShots = santaShots();
      setShots(nextShots);
      if (nextShots >= santaLadder.length) setAllEarned(true);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      recordSantaShot();
      const nextShots = santaShots();
      setShots(nextShots);
      if (nextShots >= santaLadder.length) setAllEarned(true);
      return;
    }
    event.preventDefault();
    fireShot();
  };
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlaying(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  if (!hydrated || !checked || dismissed || (!hit && allEarned) || !isSantaSeason()) return null;
  return (
    <aside ref={scene} aria-label="Santa's winter picks" className="santa-scene pointer-events-none fixed inset-x-0 bottom-10 z-40 h-40 sm:bottom-14 sm:h-48" data-playing={playing} data-hit={hit} data-aiming={aiming}>
      <div aria-hidden="true" data-testid="santa-deadeye" className="santa-deadeye pointer-events-none fixed inset-0" />
      <Link to="/topics/$slug" params={{ slug: "winter-games" }} search={{ santa: outcomeFor(shots + 1) }}
        aria-label="Explore winter game lists with Santa" title="Santa's winter picks"
        className="santa-runner pointer-events-auto absolute -bottom-7 left-4 block touch-none select-none sm:-bottom-9 focus-visible:outline-2 focus-visible:outline-primary"
        data-testid="running-santa" onClick={shoot}
        onPointerDown={beginTouch} onPointerMove={moveTouch} onPointerUp={endTouch}
        onPointerCancel={cancelTouch} onLostPointerCapture={cancelTouch}
        onContextMenu={(event) => { if (touch.current) event.preventDefault(); }}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setAiming(true); }}
        onPointerLeave={() => { if (!touch.current) setAiming(false); }}
        onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setAiming(true); }}
        onBlur={() => setAiming(false)}>
        <svg aria-hidden="true" viewBox="0 0 400 400" className="santa-sprite block">
          <g className={hit ? "santa-fallen" : undefined}>
            <g className="santa-part santa-body">
              <SantaLeg back /><SantaLeg />
              <image href={santaArt.url} width="400" height="512" />
            </g>
          </g>
          <KickedSnow />
        </svg>
      </Link>
      <div className="pointer-events-auto absolute bottom-0 right-3 flex text-muted-foreground">
        <button type="button" aria-label={playing ? "Pause Santa" : "Resume Santa"} onClick={() => setPlaying(!playing)} className="flex size-11 items-center justify-center opacity-50 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary">
          {playing ? <Pause size={13} /> : <Play size={13} />}
        </button>
        <button type="button" aria-label="Hide Santa" onClick={() => setDismissed(true)} className="flex size-11 items-center justify-center opacity-50 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary"><X size={13} /></button>
      </div>
    </aside>
  );
}