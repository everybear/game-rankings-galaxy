/** The title a list gets in search results and the browser tab.
 *  It must not repeat the page's main heading word for word, so it leads with
 *  the number of games and ends with the site name when there is room. */
const roomForBrand = 60;

export function searchTitle(title: string, games: number): string {
  const name = title.trim();
  const counted = games > 0;
  let text: string;
  if (/^(the\s+)?(best|scariest)\b/i.test(name) || /^games like\b/i.test(name)) {
    const bare = name.replace(/^the\s+/i, "");
    text = counted ? `${games} ${bare}, Ranked` : `${bare}, Ranked`;
  } else {
    text = counted ? `${name}: ${games} Picks, Ranked` : `${name}, Ranked`;
  }
  const branded = `${text} | gameode`;
  return branded.length <= roomForBrand ? branded : text;
}
