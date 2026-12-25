import { useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { X } from "lucide-react";
import { isNewYearSantaSeason, isSantaRestSeason, newYearNumber } from "@/lib/seasonal";
import tiredArt from "@/assets/santa-tired.webp.asset.json";
import newYearArt from "@/assets/santa-new-year.webp.asset.json";

// Clouds of breath leaving his mouth in the cold, one after another.
const breaths = [{ r: 9, delay: 0 }, { r: 13, delay: -0.22 }, { r: 7, delay: -0.44 }];

// Sparks flying off the tip of the sparkler: direction in degrees, length, and how far into the flicker each starts.
const sparks = [
  { a: 0, l: 26, d: 0 }, { a: 38, l: 18, d: -0.21 }, { a: 74, l: 24, d: -0.09 }, { a: 112, l: 16, d: -0.33 }, { a: 150, l: 22, d: -0.15 },
  { a: 186, l: 17, d: -0.4 }, { a: 222, l: 25, d: -0.05 }, { a: 258, l: 16, d: -0.27 }, { a: 296, l: 23, d: -0.18 }, { a: 330, l: 17, d: -0.36 },
];
// Glints on the glasses, around the year.
const glints = [{ x: -42, y: -22, s: 1, d: 0 }, { x: 40, y: -26, s: 0.8, d: -0.5 }, { x: 4, y: 20, s: 0.7, d: -0.9 }];
const mound = "M-10 410 Q-4 356 40 362 Q78 342 128 358 Q176 344 222 360 Q272 346 318 360 Q372 350 410 410 Q384 424 352 411 Q320 425 286 411 Q252 425 218 411 Q184 425 150 411 Q116 425 82 411 Q48 425 20 411 Q4 420 -10 410 Z";
const drift = "M-6 404 Q4 330 70 338 Q120 312 190 330 Q260 306 330 328 Q396 326 408 404 Z";

/**
 * Santa after his last run, sitting in the snow in the right corner of the home page:
 * December 28 to 30 worn out and breathing heavily; December 31 and January 1 rested, wearing
 * sparkly glasses of the new year and holding a lit sparkler. Then he is gone until next December.
 */
export function RestingSanta() {
  const hydrated = useHydrated();
  const [dismissed, setDismissed] = useState(false);
  if (!hydrated || dismissed) return null;
  const mode = isSantaRestSeason() ? "rest" : isNewYearSantaSeason() ? "newyear" : null;
  if (!mode) return null;
  const year = newYearNumber();
  const label = mode === "rest" ? "Santa sitting in the snow, out of breath" : `Santa sitting in the snow with ${year} glasses and a lit sparkler`;
  return (
    <aside aria-label={mode === "rest" ? "Santa, worn out after Christmas" : "Santa celebrating the New Year"} data-testid={mode === "rest" ? "resting-santa" : "new-year-santa"} className="santa-scene pointer-events-none fixed inset-x-0 bottom-10 z-40 h-40 sm:bottom-14 sm:h-48">
      <div className="absolute -bottom-7 right-2 sm:-bottom-9 sm:right-6">
        <svg role="img" aria-label={label} viewBox="0 0 400 400" className="santa-sprite santa-rest-sprite block">
          {/* The snow behind him, so he sits in it rather than on top of the page. */}
          <path d={drift} fill="var(--snow-drift-shade)" />
          {mode === "rest" ? <>
            <g className="santa-part santa-breathing"><image href={tiredArt.url} y="-22" width="400" height="400" /></g>
            <g transform="translate(160 150)">
              {breaths.map((b) => <circle key={b.delay} r={b.r} className="santa-part santa-breath" style={{ animationDelay: `${b.delay}s` }} fill="var(--snow-drift)" />)}
            </g>
          </> : <>
            <image href={newYearArt.url} y="-22" width="400" height="400" />
            {/* Novelty glasses: the year itself, in sparkly yellow, resting on his nose with an arm back to his ear. */}
            <g transform="translate(190 108) rotate(16)" data-testid="santa-year-glasses">
              <path d="M34 -4 L66 0" stroke="var(--new-year-gold-deep)" strokeWidth="5" strokeLinecap="round" />
              <text textAnchor="middle" y="15" fontSize="42" fontFamily="var(--font-display)" letterSpacing="1" fill="var(--new-year-gold)" stroke="var(--new-year-gold-deep)" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke">{year}</text>
              {glints.map((g) => <g key={g.d} transform={`translate(${g.x} ${g.y}) scale(${g.s})`}>
                <path className="santa-part santa-glint" style={{ animationDelay: `${g.d}s` }} d="M0 -9 Q1.5 -1.5 9 0 Q1.5 1.5 0 9 Q-1.5 1.5 -9 0 Q-1.5 -1.5 0 -9 Z" fill="var(--new-year-spark)" />
              </g>)}
            </g>
            {/* The lit tip of the sparkler. */}
            <g transform="translate(38 20) scale(1.5)" className="santa-sparkler">
              <circle r="7" fill="var(--new-year-spark)" className="santa-part santa-spark-core" />
              {sparks.map((k) => <g key={k.a} transform={`rotate(${k.a})`}>
                <path className="santa-part santa-spark" style={{ animationDelay: `${k.d}s` }} d={`M0 -6 L0 ${-k.l}`} stroke={k.a % 3 === 0 ? "var(--new-year-gold)" : "var(--new-year-spark)"} strokeWidth="3" strokeLinecap="round" />
              </g>)}
            </g>
          </>}
          {/* The drift in front: his boots, lap and sack sink into it, and its underside is fluffy like the rest of the snow. */}
          <path d={mound} fill="var(--snow-drift)" stroke="var(--santa-snow-edge)" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </div>
      <button type="button" aria-label="Hide Santa" onClick={() => setDismissed(true)} className="pointer-events-auto absolute bottom-0 right-[8.5rem] flex size-11 items-center justify-center text-muted-foreground opacity-50 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary sm:right-[12rem]"><X size={13} /></button>
    </aside>
  );
}
