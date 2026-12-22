import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  TWITCH_CALLBACK_PATH, randomTwitchVerifier, readTwitchToken, signTwitchToken, twitchChallenge, twitchIdentity,
  twitchLoginUrl, twitchOrigin, type TwitchBack,
} from "./twitch-link-rules";

function credentials() {
  const clientId = process.env["TWITCH_CLIENT_ID"];
  const clientSecret = process.env["TWITCH_CLIENT_SECRET"];
  const linkSecret = process.env["TWITCH_LINK_SECRET"];
  return clientId && clientSecret && linkSecret ? { clientId, clientSecret, linkSecret } : null;
}

/** Starts direct Twitch consent for this signed-in reader. The verifier travels only inside our signed state. */
export async function twitchLinkAddress(userId: string, origin: string, back: TwitchBack): Promise<{ ok: true; url: string } | { ok: false }> {
  const allowed = twitchOrigin(origin);
  const config = credentials();
  if (!allowed || !config) return { ok: false };
  const verifier = randomTwitchVerifier();
  const state = await signTwitchToken({ k: "state", u: userId, o: allowed, b: back, v: verifier, e: Date.now() + 10 * 60 * 1000 }, config.linkSecret);
  const challenge = await twitchChallenge(verifier);
  return { ok: true, url: twitchLoginUrl(config.clientId, allowed, state, challenge) };
}

const homeFor = (origin: string, back: TwitchBack) => `${origin}${back === "/dashboard" ? "/dashboard?tab=profile" : "/me"}`;

/** Exchanges Twitch's code, reads only the basic Twitch user, and signs a short-lived result for the reader's own page. */
export async function twitchReturnAddress(url: URL): Promise<string> {
  const config = credentials();
  if (!config) return "/me#twitch=failed";
  const stateText = url.searchParams.get("state") ?? "";
  const state = await readTwitchToken(stateText, config.linkSecret, Date.now());
  if (!state || state.k !== "state") return "/me#twitch=failed";
  const home = homeFor(state.o, state.b);
  const code = url.searchParams.get("code") ?? "";
  if (!code || code.length > 2000 || url.searchParams.get("error")) return `${home}#twitch=failed`;
  try {
    const answer = await fetch("https://id.twitch.tv/oauth2/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        code_verifier: state.v,
        grant_type: "authorization_code",
        redirect_uri: `${state.o}${TWITCH_CALLBACK_PATH}`,
      }).toString(),
    });
    if (!answer.ok) {
      console.error(`Twitch token exchange failed [${answer.status}]`);
      return `${home}#twitch=failed`;
    }
    const token = await answer.json() as Record<string, unknown>;
    if (typeof token["access_token"] !== "string") return `${home}#twitch=failed`;
    const users = await fetch("https://api.twitch.tv/helix/users", {
      headers: { "Client-Id": config.clientId, Authorization: `Bearer ${token["access_token"]}`, accept: "application/json" },
    });
    if (!users.ok) {
      console.error(`Twitch user lookup failed [${users.status}]`);
      return `${home}#twitch=failed`;
    }
    const identity = twitchIdentity(await users.json());
    // The access and refresh tokens are deliberately discarded here. Linking stores identity only.
    if (!identity) return `${home}#twitch=failed`;
    const result = await signTwitchToken({ k: "code", u: state.u, i: identity.id, l: identity.login, d: identity.displayName, e: Date.now() + 5 * 60 * 1000 }, config.linkSecret);
    return `${home}#twitch=${result}`;
  } catch (error) {
    console.error("Twitch connection failed", error instanceof Error ? error.message : error);
    return `${home}#twitch=failed`;
  }
}

export type TwitchLinked = { ok: true } | { ok: false; reason: "expired" | "taken" | "unavailable" };

/** Only the account that started consent may save its confirmed Twitch identity. */
export async function completeTwitchLink(userId: string, code: string): Promise<TwitchLinked> {
  const config = credentials();
  const token = config ? await readTwitchToken(code, config.linkSecret, Date.now()) : null;
  if (!token || token.k !== "code" || token.u !== userId) return { ok: false, reason: "expired" };
  const other = await supabaseAdmin.from("twitch_links").select("user_id").eq("twitch_user_id", token.i).maybeSingle();
  if (other.error) return { ok: false, reason: "unavailable" };
  if (other.data && other.data.user_id !== userId) return { ok: false, reason: "taken" };
  const saved = await supabaseAdmin.from("twitch_links").upsert({
    user_id: userId,
    twitch_user_id: token.i,
    login: token.l,
    display_name: token.d,
    linked_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (saved.error) return { ok: false, reason: saved.error.code === "23505" ? "taken" : "unavailable" };
  return { ok: true };
}
