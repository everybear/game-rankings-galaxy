import { X } from "lucide-react";

export type GenreOption = { value: string; label: string; count?: number };

const chip = "min-h-11 shrink-0 whitespace-nowrap rounded-sm border border-border px-4 py-2 text-sm font-bold aria-pressed:border-primary aria-pressed:bg-primary/10 disabled:opacity-50";

/** Genre chips readers can combine. `selected` holds lowercase genre values; several can be on at once. */
export function GenreChips({ label, options, selected, matchAll, disabled = false, onChange }: {
  label: string;
  options: readonly GenreOption[];
  selected: readonly string[];
  matchAll: boolean;
  disabled?: boolean;
  onChange: (genres: string[], matchAll: boolean) => void;
}) {
  const toggle = (value: string) => onChange(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value], matchAll);
  const name = (value: string) => options.find((option) => option.value === value)?.label ?? value;
  return (
    <div className="mb-4">
      <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap">
        <button type="button" disabled={disabled} aria-pressed={!selected.length} onClick={() => onChange([], matchAll)} className={chip}>All genres</button>
        {options.map((option) => (
          <button key={option.value} type="button" disabled={disabled} aria-pressed={selected.includes(option.value)} onClick={() => toggle(option.value)} className={chip}>
            {option.label}{option.count === undefined ? null : <span className="font-normal text-muted-foreground"> ({option.count})</span>}
          </button>
        ))}
      </div>
      {selected.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">Showing</span>
          {selected.map((value) => (
            <button key={value} type="button" disabled={disabled} onClick={() => toggle(value)} aria-label={`Remove ${name(value)}`} className="inline-flex min-h-9 items-center gap-1 rounded-sm border border-primary bg-primary/10 px-3 font-bold disabled:opacity-50">
              {name(value)}<X aria-hidden="true" className="size-3" />
            </button>
          ))}
          {selected.length > 1 && (
            <div role="group" aria-label="How to combine genres" className="ml-auto inline-flex overflow-hidden rounded-sm border border-border">
              <button type="button" disabled={disabled} aria-pressed={!matchAll} onClick={() => onChange([...selected], false)} className="min-h-9 px-3 font-bold aria-pressed:bg-primary aria-pressed:text-primary-foreground">Any of these</button>
              <button type="button" disabled={disabled} aria-pressed={matchAll} onClick={() => onChange([...selected], true)} className="min-h-9 border-l border-border px-3 font-bold aria-pressed:bg-primary aria-pressed:text-primary-foreground">All of these</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** "Horror", "Horror or Co-op", "Horror + Co-op": how the result line names the chosen genres. */
export function genreSummary(labels: readonly string[], matchAll: boolean) {
  return labels.join(matchAll ? " + " : " or ");
}
