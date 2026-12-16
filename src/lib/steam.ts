// Game images are shown straight from Steam's own servers and never copied or stored here.
// They belong to each game's publisher; every image links to the game's Steam store page.

/** Reads the Steam page number from a Steam store link, or null for any other link. */
export function steamAppId(url: string | undefined | null): number | null {
  if (!url) return null;
  const match = /^https:\/\/store\.steampowered\.com\/app\/(\d+)(?:[/?#]|$)/.exec(url.trim());
  const id = match?.[1];
  return id ? Number(id) : null;
}

export const steamStoreUrl = (id: number) => `https://store.steampowered.com/app/${id}/`;
export const steamWide = (id: number) => `https://cdn.akamai.steamstatic.com/steam/apps/${id}/header.jpg`;
export const steamTall = (id: number) => `https://cdn.akamai.steamstatic.com/steam/apps/${id}/library_600x900.jpg`;
