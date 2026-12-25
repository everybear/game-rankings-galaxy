/** How a game is played, as its official Steam store page states it.
 *  Nothing here is our opinion: a game without a checked store page shows no tags. */
export const playTagKeys = ["solo", "online-coop", "couch-coop", "coop", "pvp", "multiplayer", "cross-play", "mmo", "controller", "remote-play"] as const;
export type PlayTag = (typeof playTagKeys)[number];

const labels: Record<PlayTag, string> = {
  solo: "Solo",
  "online-coop": "Online co-op",
  "couch-coop": "Couch co-op",
  coop: "Co-op",
  pvp: "PvP",
  multiplayer: "Multiplayer",
  "cross-play": "Cross-play",
  mmo: "MMO",
  controller: "Full controller support",
  "remote-play": "Remote Play Together",
};

/** Steam store category ids and the tag each one stands for. */
const steamCategories: Record<number, PlayTag> = {
  1: "multiplayer",
  2: "solo",
  9: "coop",
  38: "online-coop",
  39: "couch-coop",
  49: "pvp",
  36: "pvp",
  37: "pvp",
  27: "cross-play",
  20: "mmo",
  28: "controller",
  44: "remote-play",
};

/** The tags to save for a game from the category ids on its Steam store page. */
export function steamPlayTags(categoryIds: readonly number[]): PlayTag[] {
  const found = new Set<PlayTag>();
  for (const id of categoryIds) {
    const tag = steamCategories[id];
    if (tag) found.add(tag);
  }
  return playTagKeys.filter((tag) => found.has(tag));
}

/** The labels readers see, in a fixed order. Plain "Co-op" is dropped when the
 *  store page already says which kind (online or couch), and plain
 *  "Multiplayer" when it says co-op, PvP or MMO. */
export function playTagLabels(tags: readonly string[] | null | undefined): string[] {
  const saved = new Set(tags ?? []);
  const specific = saved.has("online-coop") || saved.has("couch-coop");
  const kind = specific || saved.has("coop") || saved.has("pvp") || saved.has("mmo");
  return playTagKeys
    .filter((tag) => saved.has(tag) && !(tag === "coop" && specific) && !(tag === "multiplayer" && kind))
    .map((tag) => labels[tag]);
}

/** schema.org play modes for a game's search-result details. */
export function playModes(tags: readonly string[] | null | undefined): string[] {
  const saved = new Set(tags ?? []);
  const modes: string[] = [];
  if (saved.has("solo")) modes.push("https://schema.org/SinglePlayer");
  if (saved.has("coop") || saved.has("online-coop") || saved.has("couch-coop")) modes.push("https://schema.org/CoOp");
  if (saved.has("pvp") || saved.has("mmo") || saved.has("multiplayer")) modes.push("https://schema.org/MultiPlayer");
  return modes;
}
