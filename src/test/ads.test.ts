import { describe, expect, it } from "vitest";
import { adsenseClient, adsenseConfigReady, adsenseConfigured, adsenseListSlot } from "@/lib/ads";

describe("manual AdSense setup", () => {
  it("stays in preview until both real-shaped identifiers are present", () => {
    expect(adsenseConfigReady("", "")).toBe(false);
    expect(adsenseConfigReady("ca-pub-1234567890123456", "")).toBe(false);
    expect(adsenseConfigReady("ca-pub-1234567890123456", "1234567890")).toBe(true);
  });

  it("rejects placeholders and malformed identifiers", () => {
    expect(adsenseConfigReady("ca-pub-xxxx", "1234567890")).toBe(false);
    expect(adsenseConfigReady("ca-pub-1234567890123456", "your-slot-id")).toBe(false);
  });

  it("uses the owner's in-article AdSense publisher and slot IDs", () => {
    expect(adsenseClient).toBe("ca-pub-4231958661792144");
    expect(adsenseListSlot).toBe("3531815076");
    expect(adsenseConfigured).toBe(true);
  });

  it("publishes the owner's publisher ID for AdSense site verification", async () => {
    const { readFileSync } = await import("node:fs");
    expect(readFileSync("public/ads.txt", "utf8").trim()).toBe("google.com, pub-4231958661792144, DIRECT, f08c47fec0942fa0");
    expect(readFileSync("src/routes/__root.tsx", "utf8")).toContain('{ name: "google-adsense-account", content: adsenseClient }');
  });
});
