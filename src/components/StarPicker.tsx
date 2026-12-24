import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { starWord } from "@/lib/list-ratings";

/** Five large stars that fill up to the one under the pointer, with a word for the rating beside them. */
export function StarPicker({ value, onChange, label, disabled = false, popped = false }: { value: number; onChange: (stars: number) => void; label: string; disabled?: boolean; popped?: boolean }) {
  const [hover, setHover] = useState(0);
  // The server draws the stars empty and switched off. This part of the page can come alive after the account is already
  // known, and attributes that differ at that moment are never corrected, so the first draw repeats the server's.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  value = ready ? value : 0;
  disabled = disabled || !ready;
  const shown = hover || value;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <div role="group" aria-label={label} className="-ml-1.5 flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={disabled}
            aria-label={`${n} out of 5 stars`}
            aria-pressed={value === n}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(0)}
            onClick={() => onChange(n)}
            className={`grid size-11 place-items-center rounded-sm transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60${popped && n <= value ? " vote-pop" : ""}`}
            style={{ animationDelay: `${(n - 1) * 60}ms` }}
          >
            <Star aria-hidden="true" strokeWidth={1.75} className={n <= shown ? "size-8 fill-primary text-primary" : "size-8 text-muted-foreground"} />
          </button>
        ))}
      </div>
      <span aria-hidden="true" className="min-w-[5.5rem] text-sm font-bold text-primary">{starWord(shown)}</span>
    </div>
  );
}
