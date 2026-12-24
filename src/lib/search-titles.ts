/** The title a list gets in search results and the browser tab.
 *  It must not repeat the page's main heading word for word, so it leads with
 *  the number of games. ", Ranked" and the site name are added only while the
 *  whole title stays within what Google shows before cutting it off. */
const titleRoom = 60;

export function searchTitle(title: string, games: number): string {
  const name = title.trim();
  const counted = games > 0;
  let short: string;
  let full: string;
  if (/^(the\s+)?(best|scariest)\b/i.test(name) || /^games like\b/i.test(name)) {
    const bare = name.replace(/^the\s+/i, "");
    short = counted ? `${games} ${bare}` : `${bare}, Ranked`;
    full = counted ? `${short}, Ranked` : short;
  } else {
    short = counted ? `${name}: ${games} Picks` : `${name}, Ranked`;
    full = counted ? `${short}, Ranked` : short;
  }
  const branded = `${full} | gameode`;
  if (branded.length <= titleRoom) return branded;
  return full.length <= titleRoom ? full : short;
}

/** The description a list gets in search results and link previews: whole
 *  sentences of the list's intro, then as many of its games by name as fit.
 *  The intro on the page itself stays as the writer wrote it. */
const descriptionRoom = 155;

export function searchDescription(intro: string, games: string[]): string {
  const text = intro.trim().replace(/\s+/g, " ");
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z0-9"'“])/);
  let lead = "";
  for (const sentence of sentences) {
    const next = lead ? `${lead} ${sentence}` : sentence;
    if (next.length > descriptionRoom) break;
    lead = next;
  }
  if (!lead && text) {
    const cut = text.slice(0, descriptionRoom - 1);
    return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
  }

  const mentioned = lead.toLowerCase();
  const seen = new Set<string>();
  const names = games
    .map((g) => g.trim())
    .filter((g) => {
      const key = g.toLowerCase();
      if (!g || seen.has(key) || mentioned.includes(key)) return false;
      seen.add(key);
      return true;
    });
  for (let count = names.length; count >= 1; count--) {
    const shown = names.slice(0, count);
    const all = count === names.length;
    let list: string;
    if (!all) list = `${shown.join(", ")} and more`;
    else if (count === 1) list = shown[0] ?? "";
    else list = `${shown.slice(0, -1).join(", ")} and ${shown[count - 1] ?? ""}`;
    const sentence = /[.!?]$/.test(list) ? `Featuring ${list}` : `Featuring ${list}.`;
    const whole = lead ? `${lead} ${sentence}` : sentence;
    if (whole.length <= descriptionRoom) return whole;
  }
  return lead;
}
