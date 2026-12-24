import hero from "@/assets/hero.jpg.asset.json";
import rpg from "@/assets/rpg.jpg.asset.json";
import indie from "@/assets/indie.jpg.asset.json";
import horror from "@/assets/horror.jpg.asset.json";
import coop from "@/assets/coop.jpg.asset.json";
import adventure from "@/assets/adventure.jpg.asset.json";
import loop from "@/assets/desk-loop.mp4.asset.json";

// Original illustrations made for gameode. One per theme; anything else gets one of the game-world scenes, never the desk photo (the owner wants no tech pictures as stand-ins).
const byTheme: Record<string, string> = { rpg: rpg.url, indie: indie.url, horror: horror.url, "co-op": coop.url, adventure: adventure.url };

/** Stand-ins for themes without an illustration of their own. */
const scenes = [adventure.url, indie.url, rpg.url];

export const heroArt = hero.url;
export const heroLoop = loop.url;

export function artFor(theme: string): string {
  const key = theme.trim().toLowerCase();
  let n = 0;
  for (const ch of key) n += ch.charCodeAt(0);
  return byTheme[key] ?? scenes[n % scenes.length] ?? adventure.url;
}

const standIns = [
  "bg-linear-to-br from-primary/25 via-card to-secondary/20",
  "bg-linear-to-tr from-secondary/25 via-card to-primary/15",
  "bg-linear-to-b from-card via-secondary/15 to-primary/20",
] as const;

/**
 * Which part of the banner illustration a pictureless game card shows, as a horizontal position
 * from 0 to 100: stable per title, so neighboring cards show different sections of the same scene.
 */
export function sectionFor(name: string): number {
  let n = 0;
  for (const ch of name) n = (n * 31 + ch.charCodeAt(0)) % 1009;
  return Math.round((n % 11) * 10);
}

/** The colored tint of a game card that has no picture of its own: stable per title, and never a photo. */
export function standInFor(name: string): string {
  let n = 0;
  for (const ch of name) n += ch.charCodeAt(0);
  return standIns[n % standIns.length] ?? standIns[0];
}
