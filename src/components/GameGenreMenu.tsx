import { useState } from "react";
import { Menu, Check } from "lucide-react";
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetDescription, SheetClose } from "@/components/ui/sheet";
import type { GenreOption } from "@/components/GenreChips";
import { shortGenreLabel } from "@/lib/genre-label";

export function GameGenreMenu({ options, selected, matchAll, disabled, onChange }: {
  options: readonly GenreOption[];
  selected: readonly string[];
  matchAll: boolean;
  disabled: boolean;
  onChange: (genres: string[], all: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const toggle = (value: string) => onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value], matchAll);
  const shown = options.filter((o) => `${o.label} ${shortGenreLabel(o.label)}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <Sheet>
    <SheetTrigger asChild><button type="button" disabled={disabled} className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-sm border border-border bg-card px-4 text-sm font-bold disabled:opacity-50"><Menu aria-hidden="true" className="size-4" />Genres{selected.length > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">{selected.length}</span>}</button></SheetTrigger>
    <SheetContent className="flex w-[min(90vw,420px)] flex-col gap-4 sm:max-w-[420px]">
      <div className="pr-6"><SheetTitle>Filter games by genre</SheetTitle><SheetDescription className="mt-2">Pick one or combine several genres and gameplay styles.</SheetDescription></div>
      <label className="block text-xs font-bold">Find a genre<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Genre or acronym" className="mt-2 min-h-11 w-full rounded-sm border border-input bg-background px-3 text-sm" /></label>
      {selected.length > 1 && <div role="group" aria-label="How to combine genres" className="grid shrink-0 grid-cols-2 overflow-hidden rounded-sm border border-border">
        <button type="button" aria-pressed={!matchAll} onClick={() => onChange([...selected], false)} className="min-h-11 text-xs font-bold aria-pressed:bg-primary aria-pressed:text-primary-foreground">Any of these</button>
        <button type="button" aria-pressed={matchAll} onClick={() => onChange([...selected], true)} className="min-h-11 border-l border-border text-xs font-bold aria-pressed:bg-primary aria-pressed:text-primary-foreground">All of these</button>
      </div>}
      <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{selected.length} selected</span><button type="button" onClick={() => onChange([], matchAll)} className="min-h-9 font-bold text-link underline">All genres</button></div>
      <div role="group" aria-label="Choose game genres" className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-2">
        {shown.map((o) => <button key={o.value} type="button" aria-pressed={selected.includes(o.value)} onClick={() => toggle(o.value)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-sm border border-transparent px-3 py-2 text-left text-sm aria-pressed:border-primary/40 aria-pressed:bg-primary/10"><span>{shortGenreLabel(o.label)}</span>{selected.includes(o.value) && <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />}</button>)}
        {!shown.length && <p className="py-4 text-sm text-muted-foreground">No matching genres.</p>}
      </div>
      <SheetClose asChild><button type="button" className="min-h-11 shrink-0 rounded-sm bg-primary px-4 text-sm font-bold text-primary-foreground">Show games</button></SheetClose>
    </SheetContent>
  </Sheet>;
}