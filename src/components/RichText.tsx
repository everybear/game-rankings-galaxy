import type { ReactNode } from "react";
import { type Block, type Inline, inkColor, parseBlocks } from "@/lib/rich-text";

function inline(nodes: readonly Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text": return n.text;
      case "bold": return <strong key={i} className="font-bold text-foreground">{inline(n.children)}</strong>;
      case "italic": return <em key={i}>{inline(n.children)}</em>;
      case "underline": return <span key={i} className="underline decoration-2 underline-offset-4">{inline(n.children)}</span>;
      case "color": return <span key={i} data-ink={n.color} className={`font-semibold ${inkColor(n.color).className}`}>{inline(n.children)}</span>;
      case "link": return <a key={i} href={n.href} target="_blank" rel="noopener" className="text-link underline visited:text-link-visited">{inline(n.children)}</a>;
    }
  });
}

function block(b: Block, i: number): ReactNode {
  switch (b.type) {
    case "paragraph": return <p key={i}>{inline(b.children)}</p>;
    case "heading": return <h3 key={i} className="font-display text-xl uppercase text-foreground">{inline(b.children)}</h3>;
    case "quote": return <blockquote key={i} className="border-l-2 border-secondary pl-4 italic">{inline(b.children)}</blockquote>;
    case "list": return <ul key={i} className="list-disc space-y-1 pl-5 marker:text-primary">{b.items.map((item, j) => <li key={j}>{inline(item)}</li>)}</ul>;
  }
}

/** Shows a write-up with the writer's formatting. Built from a parsed tree, so no typed HTML ever runs. */
export function RichText({ text, className = "" }: { text: string; className?: string }) {
  return <div className={`space-y-4 break-words ${className}`}>{parseBlocks(text).map(block)}</div>;
}
