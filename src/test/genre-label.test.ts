import { describe, expect, it } from "vitest";
import { shortGenreLabel } from "@/lib/genre-label";
describe("familiar genre acronyms", () => {
  it("uses FPS for First-Person Shooter", () => {
    expect(shortGenreLabel("First-Person Shooter")).toBe("FPS");
  });
  it("uses TPS for Third-Person Shooter", () => {
    expect(shortGenreLabel("Third-Person Shooter")).toBe("TPS");
  });
  it("does not invent acronyms for other long genres", () => {
    expect(shortGenreLabel("Psychological Horror")).toBe("Psychological Horror");
  });
});