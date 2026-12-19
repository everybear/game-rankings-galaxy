/**
 * Formatting for game write-ups. Writers type light markers into the same plain text the lists
 * always stored, and readers see them as bold, italic, underlined, coloured or linked text:
 *   **bold**  *italic*  __underlined__  {pink:coloured}  [label](https://address)
 * Whole lines can start with "## " (subheading), "- " (bullet) or "> " (quote).
 * Text is turned into a tree here and drawn by RichText, never inserted as HTML.
 */

export const inkColors = [
  { value: "green", label: "Acid green", className: "text-primary", token: "var(--primary)" },
  { value: "pink", label: "Magenta", className: "text-secondary", token: "var(--secondary)" },
  { value: "yellow", label: "Warm yellow", className: "text-link", token: "var(--link)" },
  { value: "lilac", label: "Lilac", className: "text-link-visited", token: "var(--link-visited)" },
  { value: "blue", label: "Electric blue", className: "text-chart-3", token: "var(--chart-3)" },
] as const;

export type InkColor = (typeof inkColors)[number]["value"];

export function inkColor(value: string | null | undefined) {
  return inkColors.find((c) => c.value === value) ?? inkColors[0];
}

export type Inline =
  | { type: "text"; text: string }
  | { type: "bold" | "italic" | "underline"; children: Inline[] }
  | { type: "color"; color: InkColor; children: Inline[] }
  | { type: "link"; href: string; children: Inline[] };

export type Block =
  | { type: "paragraph" | "heading" | "quote"; children: Inline[] }
  | { type: "list"; items: Inline[][] };

const marker = new RegExp(
  [
    String.raw`\*\*(?=\S)([^\n]+?)(?<=\S)\*\*(?!\*)`, // 1 bold
    String.raw`__(?=\S)([^\n]+?)(?<=\S)__(?!_)`, // 2 underline
    String.raw`\*(?=[^\s*])([^*\n]+?)(?<=\S)\*`, // 3 italic
    String.raw`\{(${inkColors.map((c) => c.value).join("|")}):([^{}\n]+)\}`, // 4, 5 colour
    String.raw`\[([^\]\n]+)\]\((https:\/\/[^\s()]+)\)`, // 6, 7 link (secure addresses only)
  ].join("|"),
);

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  while (rest) {
    const m = marker.exec(rest);
    if (!m) break;
    if (m.index > 0) out.push({ type: "text", text: rest.slice(0, m.index) });
    if (m[1] !== undefined) out.push({ type: "bold", children: parseInline(m[1]) });
    else if (m[2] !== undefined) out.push({ type: "underline", children: parseInline(m[2]) });
    else if (m[3] !== undefined) out.push({ type: "italic", children: parseInline(m[3]) });
    else if (m[4] !== undefined && m[5] !== undefined) out.push({ type: "color", color: m[4] as InkColor, children: parseInline(m[5]) });
    else if (m[6] !== undefined && m[7] !== undefined) out.push({ type: "link", href: m[7], children: parseInline(m[6]) });
    rest = rest.slice(m.index + m[0].length);
  }
  if (rest) out.push({ type: "text", text: rest });
  return out;
}

export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of text.trim().split(/\n\s*\n/)) {
    let paragraph: string[] = [];
    let quote: string[] = [];
    let items: string[] = [];
    const flush = () => {
      if (paragraph.length) blocks.push({ type: "paragraph", children: parseInline(paragraph.join(" ")) });
      if (quote.length) blocks.push({ type: "quote", children: parseInline(quote.join(" ")) });
      if (items.length) blocks.push({ type: "list", items: items.map(parseInline) });
      paragraph = []; quote = []; items = [];
    };
    for (const raw of chunk.split("\n")) {
      const line = raw.trim();
      if (!line) continue;
      const heading = /^##\s+(.+)$/.exec(line);
      const item = /^-\s+(.+)$/.exec(line);
      const quoted = /^>\s+(.+)$/.exec(line);
      if (heading?.[1]) { flush(); blocks.push({ type: "heading", children: parseInline(heading[1]) }); }
      else if (item?.[1]) { if (paragraph.length || quote.length) flush(); items.push(item[1]); }
      else if (quoted?.[1]) { if (paragraph.length || items.length) flush(); quote.push(quoted[1]); }
      else { if (quote.length || items.length) flush(); paragraph.push(line); }
    }
    flush();
  }
  return blocks;
}

function inlineText(nodes: readonly Inline[]): string {
  return nodes.map((n) => (n.type === "text" ? n.text : inlineText(n.children))).join("");
}

/** The words alone, without any formatting markers: for word counts, summaries and search. */
export function plainText(text: string): string {
  return parseBlocks(text)
    .map((b) => (b.type === "list" ? b.items.map(inlineText).join("\n") : inlineText(b.children)))
    .join("\n\n");
}

export function countWords(text: string): number {
  return plainText(text).split(/\s+/).filter(Boolean).length;
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * Keeps a review's opening sentence visible while the rest sits in an accordion. If that cut
 * would fall inside formatting (or the review opens with a heading, list or quote), the whole
 * first paragraph stays visible instead, so readers never see stray markers.
 */
export function splitReviewOpening(review: string): { opening: string; remainder: string } {
  const text = review.trim();
  const firstBreak = /\n\s*\n/.exec(text);
  const firstChunk = firstBreak ? text.slice(0, firstBreak.index) : text;
  const afterChunk = firstBreak ? text.slice(firstBreak.index).trim() : "";
  const byParagraph = { opening: firstChunk, remainder: afterChunk };
  if (/^(##|-|>)\s/.test(firstChunk) || firstChunk.includes("\n")) return byParagraph;
  const sentence = /^[\s\S]*?[.!?](?:["'”’)\]]+)?(?=\s|$)/.exec(firstChunk);
  if (!sentence) return byParagraph;
  const opening = sentence[0];
  const tail = firstChunk.slice(opening.length).trim();
  if (squash(`${plainText(opening)} ${plainText(tail)}`) !== squash(plainText(firstChunk))) return byParagraph;
  return { opening, remainder: [tail, afterChunk].filter(Boolean).join("\n\n") };
}

export type Selection = { value: string; start: number; end: number };

/** Wraps the selected text in a pair of markers, or removes them when it is already wrapped. */
export function wrapSelection(value: string, start: number, end: number, before: string, after: string, placeholder = "text"): Selection {
  const selected = value.slice(start, end);
  if (selected && value.slice(start - before.length, start) === before && value.slice(end, end + after.length) === after) {
    return { value: value.slice(0, start - before.length) + selected + value.slice(end + after.length), start: start - before.length, end: end - before.length };
  }
  // Keep spaces outside the markers: "**word **" would not be read as bold.
  const lead = /^\s*/.exec(selected)?.[0] ?? "";
  const trail = selected.length > lead.length ? (/\s*$/.exec(selected)?.[0] ?? "") : "";
  const inner = selected.slice(lead.length, selected.length - trail.length) || placeholder;
  const from = start + lead.length + before.length;
  return { value: value.slice(0, start) + lead + before + inner + after + trail + value.slice(end), start: from, end: from + inner.length };
}

/** Starts every selected line with a marker ("## ", "- " or "> "), or removes it when all lines have it. */
export function prefixLines(value: string, start: number, end: number, prefix: string): Selection {
  const from = value.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = value.indexOf("\n", end);
  const to = nextBreak === -1 ? value.length : nextBreak;
  const lines = value.slice(from, to).split("\n");
  const allMarked = lines.every((l) => l.startsWith(prefix));
  const changed = lines.map((l) => (allMarked ? l.slice(prefix.length) : l.replace(/^(## |- |> )/, "").replace(/^/, prefix))).join("\n");
  return { value: value.slice(0, from) + changed + value.slice(to), start: from, end: from + changed.length };
}
