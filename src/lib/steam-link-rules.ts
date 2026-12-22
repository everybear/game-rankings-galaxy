// Rules for connecting a reader's Steam account. Steam confirms who the reader is on its own site
// (OpenID 2.0); gameode never sees a Steam password. Valve's terms: https://steamcommunity.com/dev/apiterms

export const STEAM_OPENID = "https://steamcommunity.com/openid/login";
export const STEAM_CALLBACK_PATH = "/api/public/steam/callback";
const OPENID_NS = "http://specs.openid.net/auth/2.0";

export const steamBacks = ["/me", "/dashboard"] as const;
export type SteamBack = (typeof steamBacks)[number];

/** Only gameode's own addresses may start a Steam sign-in or receive its answer. */
export function linkOrigin(origin: string): string | null {
  const o = origin.trim().toLowerCase();
  if (o === "https://gameode.net" || o === "https://www.gameode.net") return o;
  if (o === "http://localhost:8080") return o;
  return null;
}

/** The address on Steam's site where the reader signs in; Steam sends them back to our callback with `state`. */
export function steamLoginUrl(origin: string, state: string): string {
  const params = new URLSearchParams({
    "openid.ns": OPENID_NS,
    "openid.mode": "checkid_setup",
    "openid.return_to": `${origin}${STEAM_CALLBACK_PATH}?state=${encodeURIComponent(state)}`,
    "openid.realm": origin,
    "openid.identity": `${OPENID_NS}/identifier_select`,
    "openid.claimed_id": `${OPENID_NS}/identifier_select`,
  });
  return `${STEAM_OPENID}?${params.toString()}`;
}

const MUST_BE_SIGNED = ["claimed_id", "identity", "return_to", "response_nonce", "assoc_handle", "op_endpoint"];

/**
 * Reads the Steam account number from Steam's answer, or null when the answer is not shaped like one
 * meant for this sign-in. Steam must still confirm the answer (see `steamCheckBody`) before it is trusted.
 */
export function claimedSteamId(params: URLSearchParams, origin: string, state: string): string | null {
  // Every value may appear once only, so what we check here is exactly what Steam is asked to confirm.
  for (const key of new Set(params.keys())) if (params.getAll(key).length !== 1) return null;
  if (params.get("openid.ns") !== OPENID_NS || params.get("openid.mode") !== "id_res") return null;
  if (params.get("openid.op_endpoint") !== STEAM_OPENID) return null;
  if (params.get("openid.return_to") !== `${origin}${STEAM_CALLBACK_PATH}?state=${encodeURIComponent(state)}`) return null;
  const signed = (params.get("openid.signed") ?? "").split(",");
  if (!MUST_BE_SIGNED.every((field) => signed.includes(field))) return null;
  const claimed = params.get("openid.claimed_id") ?? "";
  if (claimed !== params.get("openid.identity")) return null;
  return /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(claimed)?.[1] ?? null;
}

/** What we send back to Steam so it confirms that it really issued this answer. */
export function steamCheckBody(params: URLSearchParams): URLSearchParams {
  const body = new URLSearchParams();
  for (const [key, value] of params) if (key.startsWith("openid.")) body.set(key, value);
  body.set("openid.mode", "check_authentication");
  return body;
}

export function steamConfirmed(answer: string): boolean {
  return answer.split("\n").some((line) => line.trim() === "is_valid:true");
}

/** `state` ties a sign-in to the account that started it; `code` carries the confirmed Steam number back to that account only. */
export type LinkToken =
  | { k: "state"; u: string; o: string; b: SteamBack; e: number }
  | { k: "code"; u: string; s: string; e: number };

const encoder = new TextEncoder();
function toBase64Url(bytes: Uint8Array): string {
  let text = "";
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  try {
    const raw = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = new Uint8Array(new ArrayBuffer(raw.length));
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}
function hmacKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signToken(payload: LinkToken, secret: string): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const mark = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(body));
  return `${body}.${toBase64Url(new Uint8Array(mark))}`;
}

/** Null unless the token was signed by us, is unchanged and has not expired. */
export async function readToken(token: string, secret: string, now: number): Promise<LinkToken | null> {
  const [body, mark, extra] = token.split(".");
  if (!body || !mark || extra !== undefined) return null;
  const markBytes = fromBase64Url(mark);
  const bodyBytes = fromBase64Url(body);
  if (!markBytes || !bodyBytes) return null;
  if (!(await crypto.subtle.verify("HMAC", await hmacKey(secret), markBytes, encoder.encode(body)))) return null;
  try {
    const value = JSON.parse(new TextDecoder().decode(bodyBytes)) as LinkToken;
    return typeof value.e === "number" && value.e > now ? value : null;
  } catch {
    return null;
  }
}

/** A reader may refresh their Steam games this often; Valve allows a limited number of requests a day. */
export const STEAM_REFRESH_WAIT_MS = 2 * 60 * 1000;
export function mayRefreshSteam(syncedAt: string | null, now: number): boolean {
  return !syncedAt || now - new Date(syncedAt).getTime() >= STEAM_REFRESH_WAIT_MS;
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const appNumber = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v > 0 && v < 2147483647 ? v : null);

/** Owned games from Steam's answer as app number, minutes played and Steam's title when it sent one; null when the reader keeps game details private on Steam. */
export function ownedGames(payload: unknown): { a: number; m: number; n?: string }[] | null {
  const response = isObject(payload) ? payload["response"] : null;
  if (!isObject(response) || !Array.isArray(response["games"])) return null;
  return response["games"].flatMap((g) => {
    const a = isObject(g) ? appNumber(g["appid"]) : null;
    if (a === null || !isObject(g)) return [];
    const minutes = g["playtime_forever"];
    const m = typeof minutes === "number" && minutes > 0 ? Math.min(Math.floor(minutes), 2000000000) : 0;
    const n = typeof g["name"] === "string" ? g["name"].trim().slice(0, 120) : "";
    return [n ? { a, m, n } : { a, m }];
  });
}

/** Wishlisted app numbers; empty when the wishlist is private or empty. */
export function wishlistApps(payload: unknown): number[] {
  const response = isObject(payload) ? payload["response"] : null;
  if (!isObject(response) || !Array.isArray(response["items"])) return [];
  return response["items"].flatMap((item) => {
    const a = isObject(item) ? appNumber(item["appid"]) : null;
    return a === null ? [] : [a];
  });
}

/** How many owned games the reader's Steam list still lacks. Personal lists have no game limit. */
export function steamListGap(listIds: readonly string[] | null, pickIds: readonly string[]): { missing: number } {
  const have = new Set(listIds ?? []);
  return { missing: new Set(pickIds.filter((id) => !have.has(id))).size };
}

export type SteamGame = { app_id: number; owned: boolean; wishlisted: boolean; playtime_minutes: number };

export function playtimeLabel(minutes: number): string {
  if (minutes <= 0) return "not played yet";
  if (minutes < 60) return "under an hour played";
  const hours = Math.round(minutes / 60);
  return `${hours.toLocaleString("en-US")} ${hours === 1 ? "hour" : "hours"} played`;
}

/** The line a signed-in reader sees next to a game they own or wishlisted on Steam. */
export function steamNote(game: SteamGame | undefined, short = false): string | null {
  if (!game) return null;
  if (game.owned) return short ? "In your Steam library" : `In your Steam library · ${playtimeLabel(game.playtime_minutes)}`;
  return game.wishlisted ? "On your Steam wishlist" : null;
}

/** How many games' achievements one import reads: one request to Steam per game, on the reader's request only. */
export const STEAM_ACHIEVEMENT_GAMES = 25;
export const achievementModes = ["recent", "picked"] as const;
export type AchievementMode = (typeof achievementModes)[number];

/** Games the reader played in the last two weeks, as Steam lists them, capped at the import limit. */
export function recentApps(payload: unknown): number[] {
  const response = isObject(payload) ? payload["response"] : null;
  if (!isObject(response) || !Array.isArray(response["games"])) return [];
  const apps = response["games"].flatMap((g) => {
    const a = isObject(g) ? appNumber(g["appid"]) : null;
    return a === null ? [] : [a];
  });
  return [...new Set(apps)].slice(0, STEAM_ACHIEVEMENT_GAMES);
}

/** The games a reader picked, keeping only ones they own on Steam, each once, capped at the import limit. */
export function pickedApps(wanted: readonly number[], owned: readonly number[]): number[] {
  const mine = new Set(owned);
  return [...new Set(wanted)].filter((a) => mine.has(a)).slice(0, STEAM_ACHIEVEMENT_GAMES);
}

/** One unlocked achievement: app, Steam's own key, game title, name, description and unlock time in seconds. */
export type SteamUnlock = { a: number; k: string; g: string; t: string; d: string; u: number };

/** Unlocked achievements from Steam's answer for one game; null when Steam did not share them (private profile, or a game without achievements). */
export function playerUnlocks(payload: unknown, appId: number): SteamUnlock[] | null {
  const stats = isObject(payload) ? payload["playerstats"] : null;
  if (!isObject(stats) || stats["success"] !== true) return null;
  const list = Array.isArray(stats["achievements"]) ? stats["achievements"] : [];
  const g = typeof stats["gameName"] === "string" ? stats["gameName"].trim().slice(0, 120) : "";
  return list.flatMap((item) => {
    if (!isObject(item) || item["achieved"] !== 1) return [];
    const k = typeof item["apiname"] === "string" ? item["apiname"].trim().slice(0, 200) : "";
    const u = typeof item["unlocktime"] === "number" && Number.isInteger(item["unlocktime"]) && item["unlocktime"] > 0 ? item["unlocktime"] : 0;
    if (!k || !u) return [];
    const name = typeof item["name"] === "string" ? item["name"].trim().slice(0, 200) : "";
    const d = typeof item["description"] === "string" ? item["description"].trim().slice(0, 500) : "";
    return [{ a: appId, k, g, t: name || k, d, u }];
  });
}
