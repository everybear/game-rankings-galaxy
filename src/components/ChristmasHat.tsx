// Fluffy December hat shared by the header logo and the homepage banner.
// The parent positions it on a letter: pass sizing/position classes in `className`.
const trim = [
  { x: 11, y: 61, r: 8 },
  { x: 21, y: 58, r: 9 },
  { x: 32, y: 60, r: 9.5 },
  { x: 43, y: 57.5, r: 9 },
  { x: 54, y: 60, r: 9.5 },
  { x: 65, y: 58, r: 9 },
  { x: 75, y: 61, r: 8.5 },
  { x: 16, y: 66, r: 6 },
  { x: 38, y: 67, r: 6.5 },
  { x: 60, y: 67, r: 6.5 },
  { x: 71, y: 66, r: 5.5 },
];

const pom = [
  { x: 86, y: 45, r: 7.5 },
  { x: 80, y: 41, r: 4.5 },
  { x: 87, y: 37.5, r: 4.5 },
  { x: 93, y: 42, r: 4.5 },
  { x: 92.5, y: 49.5, r: 4.5 },
  { x: 85, y: 52.5, r: 4.5 },
  { x: 79.5, y: 48, r: 4.5 },
];

export function ChristmasHat({ className, testId }: { className: string; testId: string }) {
  return (
    <svg
      aria-hidden="true"
      data-testid={testId}
      viewBox="0 0 100 76"
      fill="none"
      className={`pointer-events-none absolute select-none ${className}`}
    >
      <path
        d="M13 60 C9 38 24 14 47 11 C64 9 79 22 86 42 C79 35 71 33 65 35 C71 43 75 52 76 60 Z"
        fill="var(--holiday-red)"
      />
      <path d="M65 35 C71 33 79 35 86 42 C83 31 77 21 68 15 C71 23 70 30 65 35 Z" fill="var(--holiday-red-deep)" />
      <path
        d="M27 50 C28 38 36 27 48 23 M44 52 C45 44 49 37 56 33"
        stroke="var(--holiday-red-deep)"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.55"
      />
      {trim.map((c) => (
        <circle key={`s${c.x}`} cx={c.x + 0.8} cy={c.y + 2.6} r={c.r} fill="var(--holiday-trim-shade)" />
      ))}
      {trim.map((c) => (
        <circle key={`t${c.x}`} cx={c.x} cy={c.y} r={c.r} fill="var(--holiday-trim)" />
      ))}
      {pom.map((c) => (
        <circle key={`ps${c.x}`} cx={c.x + 0.8} cy={c.y + 1.8} r={c.r} fill="var(--holiday-trim-shade)" />
      ))}
      {pom.map((c) => (
        <circle key={`p${c.x}`} cx={c.x} cy={c.y} r={c.r} fill="var(--holiday-trim)" />
      ))}
    </svg>
  );
}
