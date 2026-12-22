// Direct Twitch OAuth. Twitch confirms the reader's identity on its own site; gameode never sees a password.
// Official flow: https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/

export const TWITCH_AUTHORIZE_URL = "https://id.twitch.tv/oauth2/authorize";
export const TWITCH_CALLBACK_PATH = "/api/public/twitch/callback";
export const twitchBacks = ["/me", "/dashboard"] as const;
export type TwitchBack = (typeof twitchBacks)[number];

export function twitchOrigin(origin: string): string | null {
  const value = origin.trim().toLowerCase();
  return ["https://gameode.net", "https://www.gameode.net", "http://localhost:8080"].includes(value) ? value : null;
}

export type TwitchState = { k: "state"; u: string; o: string; b: TwitchBack; v: string; e: number };
export type TwitchCode = { k: "code"; u: string; i: string; l: string; d: string; e: number };
export type TwitchToken = TwitchState | TwitchCode;
export type TwitchIdentity = { id: string; login: string; displayName: string };

const encoder = new TextEncoder();
function toBase64Url(bytes: Uint8Array): string {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  try {
    const raw = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = new Uint8Array(new ArrayBuffer(raw.length));
    for (let index = 0; index < raw.length; index++) bytes[index] = raw.charCodeAt(index);
    return bytes;
  } catch {
    return null;
  }
}
function hmacKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signTwitchToken(payload: TwitchToken, secret: string): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const mark = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(body));
  return `${body}.${toBase64Url(new Uint8Array(mark))}`;
}

function validPayload(value: unknown, now: number): value is TwitchToken {
  if (typeof value !== "object" || value === null) return false;
  const token = value as Record<string, unknown>;
  if (typeof token["e"] !== "number" || token["e"] <= now || typeof token["u"] !== "string" || !/^[0-9a-f-]{36}$/i.test(token["u"])) return false;
  if (token["k"] === "state") return typeof token["o"] === "string" && !!twitchOrigin(token["o"]) && twitchBacks.includes(token["b"] as TwitchBack) && typeof token["v"] === "string" && /^[A-Za-z0-9_-]{43,128}$/.test(token["v"]);
  if (token["k"] === "code") return typeof token["i"] === "string" && /^[0-9]+$/.test(token["i"]) && typeof token["l"] === "string" && /^[A-Za-z0-9_]{3,25}$/.test(token["l"]) && typeof token["d"] === "string" && token["d"].length <= 100;
  return false;
}

/** Null unless our own server signed the token, it is unchanged and it has not expired. */
export async function readTwitchToken(token: string, secret: string, now: number): Promise<TwitchToken | null> {
  if (token.length > 4000) return null;
  const [body, mark, extra] = token.split(".");
  if (!body || !mark || extra !== undefined) return null;
  const markBytes = fromBase64Url(mark);
  const bodyBytes = fromBase64Url(body);
  if (!markBytes || !bodyBytes) return null;
  if (!(await crypto.subtle.verify("HMAC", await hmacKey(secret), markBytes, encoder.encode(body)))) return null;
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bodyBytes));
    return validPayload(value, now) ? value : null;
  } catch {
    return null;
  }
}

export function randomTwitchVerifier(): string {
  const bytes = new Uint8Array(48);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export async function twitchChallenge(verifier: string): Promise<string> {
  return toBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(verifier))));
}

/** Get Users needs no extra permission scope; the empty list deliberately excludes email, chat and followers. */
export function twitchLoginUrl(clientId: string, origin: string, state: string, challenge: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}${TWITCH_CALLBACK_PATH}`,
    response_type: "code",
    scope: "",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  return `${TWITCH_AUTHORIZE_URL}?${params.toString()}`;
}

export function twitchIdentity(payload: unknown): TwitchIdentity | null {
  if (typeof payload !== "object" || payload === null) return null;
  const rows = (payload as Record<string, unknown>)["data"];
  const first: unknown = Array.isArray(rows) ? rows[0] : null;
  if (typeof first !== "object" || first === null) return null;
  const user = first as Record<string, unknown>;
  if (typeof user["id"] !== "string" || !/^[0-9]+$/.test(user["id"])) return null;
  if (typeof user["login"] !== "string" || !/^[A-Za-z0-9_]{3,25}$/.test(user["login"])) return null;
  return { id: user["id"], login: user["login"], displayName: typeof user["display_name"] === "string" ? user["display_name"].slice(0, 100) : user["login"] };
}

export function twitchProfileUrl(login: string): string {
  return `https://www.twitch.tv/${encodeURIComponent(login)}`;
}
