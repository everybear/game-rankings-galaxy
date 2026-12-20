import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useState } from "react";
import { RichText } from "@/components/RichText";
import { FormatField } from "@/components/FormatField";
import { ReviewAccordion } from "@/components/ReviewAccordion";
import { countWords, inkColor, parseBlocks, plainText, prefixLines, splitReviewOpening, wrapSelection } from "@/lib/rich-text";
import { splitReviews, withReviews } from "@/lib/articles";

afterEach(cleanup);

describe("writer formatting", () => {
  it("draws bold, italic, underline, colours and secure links", () => {
    const { container } = render(<RichText text="**Bold** *Italic* __Underlined__ {pink:Neon} [Steam](https://store.steampowered.com/)" />);
    expect(container.querySelector("strong")?.textContent).toBe("Bold");
    expect(container.querySelector("em")?.textContent).toBe("Italic");
    expect(screen.getByText("Underlined").className).toContain("underline");
    expect(screen.getByText("Neon").getAttribute("data-ink")).toBe("pink");
    expect(screen.getByRole("link", { name: "Steam" }).getAttribute("href")).toBe("https://store.steampowered.com/");
  });
  it("shows nested formatting and keeps the markers out of word counts", () => {
    render(<RichText text="**{green:*Good game*}**" />);
    expect(screen.getByText("Good game").closest("strong")).not.toBeNull();
    expect(countWords("## The verdict\n\n- **Good game**\n- {blue:Buy it}" )).toBe(6);
  });
  it("supports subheadings, bullets and quotes without changing plain prose", () => {
    const text = "First paragraph.\n\n## The verdict\n- Fun\n- Hard\n> Bring snacks.\n\nLast paragraph.";
    expect(parseBlocks(text).map((b) => b.type)).toEqual(["paragraph", "heading", "list", "quote", "paragraph"]);
    render(<RichText text={text} />);
    expect(screen.getByRole("heading", { name: "The verdict" })).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(plainText("Regular prose.\n\nAnother paragraph.")).toBe("Regular prose.\n\nAnother paragraph.");
  });
  it("never runs pasted HTML or turns unsafe links into anchors", () => {
    const text = '<script>alert(1)</script> [Bad](javascript:alert) [HTTP](http://example.com) {red:Red}';
    const { container } = render(<RichText text={text} />);
    expect(container.querySelector("script")).toBeNull();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(container.textContent).toBe(text);
  });
  it("wraps selected words, leaves spaces outside and can toggle a wrapper off", () => {
    expect(wrapSelection("Good game", 0, 4, "**", "**")).toEqual({ value: "**Good** game", start: 2, end: 6 });
    expect(wrapSelection("**Good** game", 2, 6, "**", "**")).toEqual({ value: "Good game", start: 0, end: 4 });
    expect(wrapSelection("Good game", 0, 5, "*", "*").value).toBe("*Good* game");
    expect(wrapSelection("", 0, 0, "{green:", "}").value).toBe("{green:text}");
  });
  it("adds or removes whole-line bullets and replaces a different block format", () => {
    expect(prefixLines("A\nB", 0, 3, "- ").value).toBe("- A\n- B");
    expect(prefixLines("- A\n- B", 0, 7, "- ").value).toBe("A\nB");
    expect(prefixLines("## A", 0, 4, "> ").value).toBe("> A");
  });
  it("preserves colours through the existing review save/load split", () => {
    const game = { title: "Game", platforms: "PC", blurb: "**Fun**", review: "{lilac:Very good.} More." };
    const stored = splitReviews([game]);
    expect(stored.entries[0]?.blurb).toBe("**Fun**");
    expect(withReviews(stored.entries, stored.reviews)[0]?.review).toBe(game.review);
  });
  it("does not split a colour or emphasis marker at a review sentence boundary", () => {
    const text = "**Good game. Very good.** More here.\n\nAnd more.";
    expect(splitReviewOpening(text)).toEqual({ opening: "**Good game. Very good.** More here.", remainder: "And more." });
    expect(splitReviewOpening("Good game. More here.")).toEqual({ opening: "Good game.", remainder: "More here." });
    expect(splitReviewOpening("{pink:Good game.} More here.\n\nAnd more.").opening).toBe("{pink:Good game.} More here.");
  });
  it("keeps formatted review openings and remainder readable in the accordion", () => {
    render(<ReviewAccordion review="**Good game.**\n\n- {green:Buy it}\n- Bring snacks" />);
    expect(screen.getByText("Good game.").closest("strong")).not.toBeNull();
    expect(screen.getByText("Buy it").getAttribute("data-ink")).toBe("green");
  });
  it("shows a preview from the same typed write-up and keeps the editor's value intact", () => {
    function Field() { const [v, setV] = useState("**Good** {pink:game}"); return <FormatField label="Game description" rows={3} value={v} onChange={setV} placeholder="Write" />; }
    render(<Field />);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(screen.getByText("Good").closest("strong")).not.toBeNull();
    expect((screen.getByRole("textbox", { name: "Game description" }) as HTMLTextAreaElement).value).toBe("**Good** {pink:game}");
  });
  it("uses the site's available palette, defaulting safely for old accounts", () => {
    expect(inkColor("lilac").value).toBe("lilac");
    expect(inkColor("unknown").value).toBe("green");
    expect(inkColor(undefined).value).toBe("green");
  });
});
