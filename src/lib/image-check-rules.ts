import { entryImage, gameImage } from "./stores";
import { canonicalArticleSlug } from "./article-urls";

/** How many images one run of the check tests; the hourly schedule works through the rest. */
export const IMAGES_PER_RUN = 150;
/** An image that can't be reached (timeout, server error, blocked) is flagged only after this many checks in a row. */
export const UNSURE_CHECKS_TO_FLAG = 3;
/** At most this many pages are remembered per image. */
const USES_PER_IMAGE = 25;

export type ImageOutcome = "ok" | "broken" | "unsure";
export type ImageUse = { source: "list" | "game"; slug: string; page: string; game: string };
export type ImageSourceRow = {
  source: string;
  page_slug: string;
  page_title: string;
  game_title: string;
  store_url: string | null;
  image_url: string | null;
  steam_app_id: number | null;
};

/** The image address a reader's browser loads for this list entry or game page, or null when none is expected. */
export function imageForSource(row: ImageSourceRow): string | null {
  if (row.source === "game") return gameImage({ steam_app_id: row.steam_app_id, image_url: row.image_url });
  return entryImage({ ...(row.store_url ? { store_url: row.store_url } : {}), ...(row.image_url ? { image_url: row.image_url } : {}) });
}

/** Collects, per image address, the lists and game pages that show it. */
export function addImageUses(into: Map<string, ImageUse[]>, rows: readonly ImageSourceRow[]): void {
  for (const row of rows) {
    const url = imageForSource(row);
    if (!url || url.length > 2000 || !isStoreImageAddress(url)) continue;
    const source = row.source === "game" ? "game" : "list";
    const slug = source === "list" ? canonicalArticleSlug(row.page_slug) : row.page_slug;
    const uses = into.get(url) ?? [];
    if (!into.has(url)) into.set(url, uses);
    if (uses.length >= USES_PER_IMAGE || uses.some((u) => u.source === source && u.slug === slug)) continue;
    uses.push({ source, slug, page: row.page_title, game: row.game_title });
  }
}

/**
 * Whether the checker may request this address: a secure, public web address on the standard port.
 * Numeric addresses, single-word and private network names are refused, so a pasted link can never
 * point the server at something that is not a public website.
 */
export function isPublicImageAddress(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port !== "" || url.username !== "" || url.password !== "") return false;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (host.startsWith("[") || host.includes(":")) return false;
  const labels = host.split(".");
  const last = labels[labels.length - 1] ?? "";
  // A real public name ends in letters; this also rules out every numeric address form.
  if (labels.length < 2 || labels.some((l) => l === "") || !/^[a-z][a-z0-9-]*$/.test(last)) return false;
  return !["local", "localhost", "internal", "intranet", "lan", "home", "corp", "test", "invalid", "example", "onion", "arpa"].includes(last);
}

/** Store and publisher image hosts the checker may contact: these names and anything under them. */
export const STORE_IMAGE_HOSTS = [
  "steamstatic.com", "steampowered.com", "epicgames.com", "nintendo.com", "playstation.com", "xboxlive.com", "microsoft.com",
  "gog.com", "gog-statics.com", "itch.io", "itch.zone", "humblebundle.com", "ubisoft.com", "ea.com", "blizzard.com", "minecraft.net",
  "blz-contentstack-images.akamaized.net", "cdn.prod.website-files.com", "garticphone.com",
] as const;

/**
 * Whether the checker may request this address: a public address on one of the store hosts above.
 * A link a writer pastes can therefore never send the server to a site of their choosing; images
 * hosted elsewhere still show on the pages but are not tested.
 */
export function isStoreImageAddress(value: string): boolean {
  if (!isPublicImageAddress(value)) return false;
  const host = new URL(value).hostname.toLowerCase().replace(/\.$/, "");
  return STORE_IMAGE_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

/**
 * What a store's answer says about an image. "Not found" and a web page in place of a picture
 * are certain; timeouts, server errors and refusals may be temporary, so they are only "unsure".
 */
export function classifyImageResponse(status: number, contentType: string): ImageOutcome {
  if (status >= 200 && status < 300) return /^\s*text\//i.test(contentType) ? "broken" : "ok";
  if (status >= 500 || [401, 403, 408, 425, 429].includes(status)) return "unsure";
  return status >= 400 ? "broken" : "unsure";
}

type ImageState = { result: ImageOutcome; failures: number; flagged: boolean; failing_since: string | null };

/** A certain failure is flagged at once; an unsure one only after several checks in a row; only a good check clears a flag. */
export function nextImageState(previous: { failures: number; flagged: boolean; failing_since: string | null }, outcome: ImageOutcome, now: string): ImageState {
  if (outcome === "ok") return { result: "ok", failures: 0, flagged: false, failing_since: null };
  const failures = previous.failures + 1;
  return {
    result: outcome,
    failures,
    flagged: previous.flagged || outcome === "broken" || failures >= UNSURE_CHECKS_TO_FLAG,
    failing_since: previous.failing_since ?? now,
  };
}

export function imageProblemLabel(result: string, status: number | null): string {
  if (result === "broken") return status === 404 || status === 410 ? "The store no longer has this image" : status && status < 300 ? "The link opens a web page, not a picture" : `The store refused this image (error ${status ?? "unknown"})`;
  return status ? `Couldn't be loaded ${UNSURE_CHECKS_TO_FLAG} checks in a row (error ${status})` : `Didn't answer ${UNSURE_CHECKS_TO_FLAG} checks in a row`;
}

export type ImageCheckProgress = { checked: number; remaining: number; flagged: number; total: number; since: string };
