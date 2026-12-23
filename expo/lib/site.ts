/** Where the website lives: shared links point here so anyone can open them, with or without the app. */
export const siteOrigin = "https://gameode.net";

export function profileLink(username: string): string {
  return `${siteOrigin}/members/${encodeURIComponent(username)}`;
}
