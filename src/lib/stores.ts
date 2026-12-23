import { steamAppId, steamStoreUrl, steamTall, steamWide } from './steam';
import { isStoreLink } from './rating-rules';

/** Known official stores are ordinary links, not affiliate links. Match hosts, never substrings. */
export function officialStore(url: string | null | undefined): string | null {
  if (!url || !isStoreLink(url)) return null;
  const host = new URL(url).hostname.toLowerCase();
  if (steamAppId(url)) return 'Steam';
  const domains: [string, string][] = [['nintendo.com','Nintendo'],['playstation.com','PlayStation'],['store.epicgames.com','Epic Games'],['blizzard.com','Battle.net'],['minecraft.net','Minecraft'],['xbox.com','Xbox'],['microsoft.com','Microsoft Store'],['gog.com','GOG'],['hoyoverse.com','HoYoverse'],['pathoftitans.com','Official site'],['fractalsoftworks.com','Official site'],['vintagestory.at','Official site'],['beyondallreason.info','Official site'],['garticphone.com','Official site']];
  return domains.find(([d]) => host === d || host.endsWith('.'+d))?.[1] ?? null;
}
export function affiliateStore(url: string | null | undefined): boolean {
  return !!url && isStoreLink(url) && !officialStore(url);
}
export function storeLabel(url: string): string {
  const name = officialStore(url);
  if (name === 'Nintendo' && url.includes('super-nintendo-entertainment-system-nintendo-switch-online')) return 'Nintendo Switch Online ↗';
  return name ? name === 'Official site' ? 'Visit official site ↗' : `Get it on ${name} ↗` : 'Check the price ↗';
}
export function entryImage(entry: {store_url?: string; image_url?: string}): string | null {
  if (entry.image_url && isStoreLink(entry.image_url)) return entry.image_url;
  const id = steamAppId(entry.store_url);
  return id ? steamWide(id) : null;
}
export function gameStore(game: {steam_app_id: number | null; store_url: string | null}): string | null {
  return game.steam_app_id ? steamStoreUrl(game.steam_app_id) : game.store_url && isStoreLink(game.store_url) ? game.store_url : null;
}
export function gameImage(game: {steam_app_id: number | null; image_url: string | null}): string | null {
  if (game.image_url && isStoreLink(game.image_url)) return game.image_url;
  return game.steam_app_id ? steamWide(game.steam_app_id) : null;
}
/** The tall cover for browse cards: a saved store cover first, since newer Steam pages have none at the standard address. Null means only wide artwork exists, which cards show whole instead of cropping. */
export function gameCover(game: {steam_app_id: number | null; cover_url?: string | null}): string | null {
  if (game.cover_url && isStoreLink(game.cover_url)) return game.cover_url;
  return game.steam_app_id ? steamTall(game.steam_app_id) : null;
}

/** Where classic console box art is loaded from: the libretro-thumbnails collection, linked and never copied. */
export const CLASSIC_ART_PREFIX = 'https://raw.githubusercontent.com/libretro-thumbnails/';
/** Whether a picture is classic box art from libretro-thumbnails rather than a store's own artwork. */
export function isClassicArt(url: string | null | undefined): boolean {
  return !!url && url.startsWith(CLASSIC_ART_PREFIX);
}
