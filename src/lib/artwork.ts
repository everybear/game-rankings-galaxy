import hero from "@/assets/hero.jpg.asset.json";
import rpg from "@/assets/rpg.jpg.asset.json";
import indie from "@/assets/indie.jpg.asset.json";
import horror from "@/assets/horror.jpg.asset.json";
import coop from "@/assets/coop.jpg.asset.json";
import adventure from "@/assets/adventure.jpg.asset.json";
import loop from "@/assets/desk-loop.mp4.asset.json";

// Original illustrations made for gameode. One per theme; anything else falls back to the hero art.
const byTheme: Record<string, string> = { rpg: rpg.url, indie: indie.url, horror: horror.url, "co-op": coop.url, adventure: adventure.url };

export const heroArt = hero.url;
export const heroLoop = loop.url;

export function artFor(theme: string): string {
  return byTheme[theme.trim().toLowerCase()] ?? hero.url;
}

const crops = ["object-left", "object-center", "object-right"] as const;

/** Picks a stable crop per name so cards sharing a theme do not look identical. */
export function cropFor(name: string): string {
  let n = 0;
  for (const ch of name) n += ch.charCodeAt(0);
  return crops[n % crops.length] ?? "object-center";
}
