const abbreviations: Record<string, string> = {
  "first-person shooter": "FPS",
  "first person shooter": "FPS",
  "third-person shooter": "TPS",
  "third person shooter": "TPS",
  "role-playing": "RPG",
  "role-playing game": "RPG",
  "action role-playing": "ARPG",
  "action role-playing game": "ARPG",
  "action rpg": "ARPG",
  "japanese role-playing game": "JRPG",
  "massively multiplayer online role-playing": "MMORPG",
  "massively multiplayer online role-playing game": "MMORPG",
  "massively multiplayer online": "MMO",
  "massively multiplayer": "MMO",
  "real-time strategy": "RTS",
  "multiplayer online battle arena": "MOBA",
};

/** Only established acronyms. Full source labels stay available to filters and readers. */
export function shortGenreLabel(genre: string): string {
  return abbreviations[genre.trim().toLowerCase()] ?? genre;
}