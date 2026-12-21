import { useRef, useState } from "react";
import { Bold, Eye, EyeOff, Heading2, Italic, Link2, List, Quote, Underline } from "lucide-react";
import { RichText } from "@/components/RichText";
import { type Selection, countWords, inkColors, prefixLines, wrapSelection } from "@/lib/rich-text";

const tool = "inline-flex size-11 shrink-0 items-center justify-center rounded-sm border border-border text-foreground transition hover:border-dash hover:text-dash disabled:opacity-50";

/** A write-up box with formatting buttons, color selection and a preview of what readers will see. */
export function FormatField({ label, value, onChange, rows, placeholder, disabled = false }: {
  label: string; value: string; onChange: (value: string) => void; rows: number; placeholder: string; disabled?: boolean;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  const [linkError, setLinkError] = useState(false);

  function apply(change: (value: string, start: number, end: number) => Selection) {
    const el = box.current;
    if (!el) return;
    const next = change(el.value, el.selectionStart, el.selectionEnd);
    onChange(next.value);
    // Put the cursor back on the changed words once the box has the new text.
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(next.start, next.end); });
  }
  const wrap = (before: string, after: string) => apply((v, s, e) => wrapSelection(v, s, e, before, after));
  const lines = (prefix: string) => apply((v, s, e) => prefixLines(v, s, e, prefix));
  function link() {
    const address = window.prompt("Paste the link address (it must start with https://)")?.trim();
    if (address === undefined || address === "") return;
    const ok = /^https:\/\/[^\s()]+$/.test(address);
    setLinkError(!ok);
    if (ok) apply((v, s, e) => wrapSelection(v, s, e, "[", `](${address})`, "link text"));
  }

  const words = countWords(value);
  return (
    <div className="mt-3">
      <div className="flex items-end justify-between gap-3">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-xs text-muted-foreground">{words} {words === 1 ? "word" : "words"}</span>
      </div>
      <div role="toolbar" aria-label={`Formatting for ${label}`} className="mt-1 flex flex-wrap items-center gap-1.5 rounded-t-sm border border-b-0 border-input bg-card/60 p-1.5">
        <button type="button" disabled={disabled} className={tool} aria-label="Bold" title="Bold" onClick={() => wrap("**", "**")}><Bold aria-hidden="true" className="size-4" /></button>
        <button type="button" disabled={disabled} className={tool} aria-label="Italic" title="Italic" onClick={() => wrap("*", "*")}><Italic aria-hidden="true" className="size-4" /></button>
        <button type="button" disabled={disabled} className={tool} aria-label="Underline" title="Underline" onClick={() => wrap("__", "__")}><Underline aria-hidden="true" className="size-4" /></button>
        <button type="button" disabled={disabled} className={tool} aria-label="Link" title="Link" onClick={link}><Link2 aria-hidden="true" className="size-4" /></button>
        <button type="button" disabled={disabled} className={tool} aria-label="Subheading" title="Subheading" onClick={() => lines("## ")}><Heading2 aria-hidden="true" className="size-4" /></button>
        <button type="button" disabled={disabled} className={tool} aria-label="Bullet list" title="Bullet list" onClick={() => lines("- ")}><List aria-hidden="true" className="size-4" /></button>
        <button type="button" disabled={disabled} className={tool} aria-label="Quote" title="Quote" onClick={() => lines("> ")}><Quote aria-hidden="true" className="size-4" /></button>
        <span role="group" aria-label="Text color" className="flex min-w-0 flex-wrap items-center gap-1.5 border-l border-border pl-1.5">
          {inkColors.map((c) => (
            <button key={c.value} type="button" disabled={disabled} className={tool} aria-label={`${c.label} text`} title={`${c.label} text`} onClick={() => wrap(`{${c.value}:`, "}")}>
              <span aria-hidden="true" className="size-5 rounded-full" style={{ backgroundColor: c.token }} />
            </button>
          ))}
        </span>
        <button type="button" className={`${tool} ml-auto w-auto gap-2 px-3 text-xs font-bold`} aria-pressed={preview} onClick={() => setPreview((p) => !p)}>
          {preview ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}{preview ? "Hide preview" : "Preview"}
        </button>
      </div>
      <textarea ref={box} aria-label={label} disabled={disabled} rows={rows} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)}
        className="block w-full rounded-b-sm border border-input bg-background px-3 py-2 outline-hidden focus:border-dash" />
      {linkError && <p role="alert" className="mt-1 text-xs text-destructive">That link was not added: the address must start with https:// and contain no spaces.</p>}
      {preview && (
        <div data-testid="format-preview" className="mt-2 rounded-sm border border-dashed border-border bg-card/40 p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">How readers will see it</p>
          {value.trim() ? <RichText text={value} className="leading-relaxed text-foreground/90" /> : <p className="text-sm text-muted-foreground">Nothing written yet.</p>}
        </div>
      )}
    </div>
  );
}
