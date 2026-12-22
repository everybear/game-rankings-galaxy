import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  STEAM_OPENID, claimedSteamId, linkOrigin, mayRefreshSteam, ownedGames, readToken, signToken, steamCheckBody,
  steamConfirmed, steamLoginUrl, wishlistApps, type SteamBack,
} from "./steam-link-rules";
import { fillGameGenres } from "./game-genres.server";
import { fillSteamArtwork } from "./steam-art.server";

function secret(): string {
  const value = process.env["STEAM_LINK_SECRET"];
  if (!value) throw new Error("Steam linking is not configured");
  return value;
}

/** Where to send a signed-in reader so Steam can confirm their account. */
export async function steamLinkAddress(userId: string, origin: string, back: SteamBack): Promise<{ ok: true; url: string } | { ok: false }> {
  const allowed = linkOrigin(origin);
  if (!allowed) return { ok: false };
  const state = await signToken({ k: "state", u: userId, o: allowed, b: back, e: Date.now() + 10 * 60 * 1000 }, secret());
  return { ok: true, url: steamLoginUrl(allowed, state) };
}

/**
 * Handles Steam sending the reader back. Nothing is saved here: once Steam confirms its answer, the reader
 * returns to their own page with a short-lived code that only the account that started the sign-in can use.
 */
export async function steamReturnAddress(url: URL): Promise<string> {
  const stateText = url.searchParams.get("state") ?? "";
  const state = await readToken(stateText, secret(), Date.now());
  if (!state || state.k !== "state" || !linkOrigin(state.o)) return "/me#steam=failed";
  const home = `${state.o}${state.b === "/dashboard" ? "/dashboard?tab=profile" : "/me"}`;
  const steamId = claimedSteamId(url.searchParams, state.o, stateText);
  if (!steamId) return `${home}#steam=failed`;
  try {
    const answer = await fetch(STEAM_OPENID, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: steamCheckBody(url.searchParams).toString(),
    });
    if (!answer.ok || !steamConfirmed(await answer.text())) return `${home}#steam=failed`;
  } catch (error) {
    console.error("steam sign-in check failed", error instanceof Error ? error.message : error);
    return `${home}#steam=failed`;
  }
  const code = await signToken({ k: "code", u: state.u, s: steamId, e: Date.now() + 5 * 60 * 1000 }, secret());
  return `${home}#steam=${code}`;
}

export type SteamSync = { ok: true; kept: number } | { ok: false; reason: "none" | "wait" | "off" | "steam" | "unavailable" };
export type SteamLinked = { ok: true; sync: SteamSync } | { ok: false; reason: "expired" | "taken" | "unavailable" };

/** Saves the Steam account that Steam confirmed for this reader, then reads their games once. */
export async function completeSteamLink(userId: string, code: string): Promise<SteamLinked> {
  const token = await readToken(code, secret(), Date.now());
  if (!token || token.k !== "code" || token.u !== userId) return { ok: false, reason: "expired" };
  const [other, mine] = await Promise.all([
    supabaseAdmin.from("steam_links").select("user_id").eq("steam_id", token.s).maybeSingle(),
    supabaseAdmin.from("steam_links").select("steam_id").eq("user_id", userId).maybeSingle(),
  ]);
  if (other.error || mine.error) return { ok: false, reason: "unavailable" };
  if (other.data && other.data.user_id !== userId) return { ok: false, reason: "taken" };
  if (mine.data && mine.data.steam_id !== token.s) {
    // A different Steam account replaces the old one, and the old one's saved games go with it.
    const gone = await supabaseAdmin.from("steam_links").delete().eq("user_id", userId);
    if (gone.error) return { ok: false, reason: "unavailable" };
  }
  if (!mine.data || mine.data.steam_id !== token.s) {
    const saved = await supabaseAdmin.from("steam_links").insert({ user_id: userId, steam_id: token.s });
    if (saved.error) return { ok: false, reason: saved.error.code === "23505" ? "taken" : "unavailable" };
  }
  return { ok: true, sync: await syncSteam(userId, true) };
}

async function steamApi(path: string, params: Record<string, string>): Promise<unknown | null> {
  const key = process.env["STEAM_WEB_API_KEY"];
  if (!key) return null;
  const response = await fetch(`https://api.steampowered.com${path}?${new URLSearchParams(params).toString()}`, {
    headers: { "x-webapi-key": key, accept: "application/json" },
  });
  if (!response.ok) {
    console.error(`Steam request failed [${response.status}] ${path}`);
    return null;
  }
  return response.json();
}

/**
 * Reads a connected reader's Steam name, picture, owned games and wishlist, only when that reader asks.
 * Owned games the directory lacks are added to it by their Steam title, then every owned game is kept (see save_steam_library).
 */
export async function syncSteam(userId: string, force = false): Promise<SteamSync> {
  const link = await supabaseAdmin.from("steam_links").select("steam_id, synced_at").eq("user_id", userId).maybeSingle();
  if (link.error) return { ok: false, reason: "unavailable" };
  if (!link.data) return { ok: false, reason: "none" };
  if (!force && !mayRefreshSteam(link.data.synced_at, Date.now())) return { ok: false, reason: "wait" };
  if (!process.env["STEAM_WEB_API_KEY"]) {
    await supabaseAdmin.from("steam_links").update({ library_status: "unavailable" }).eq("user_id", userId);
    return { ok: false, reason: "off" };
  }
  const steamid = link.data.steam_id;
  let summary: unknown, owned: unknown, wishlist: unknown;
  try {
    [summary, owned, wishlist] = await Promise.all([
      steamApi("/ISteamUser/GetPlayerSummaries/v2/", { steamids: steamid }),
      steamApi("/IPlayerService/GetOwnedGames/v1/", { steamid, include_played_free_games: "1", include_appinfo: "1" }),
      steamApi("/IWishlistService/GetWishlist/v1/", { steamid }),
    ]);
  } catch (error) {
    console.error("steam sync failed", error instanceof Error ? error.message : error);
    return { ok: false, reason: "steam" };
  }
  if (summary === null || owned === null) return { ok: false, reason: "steam" };
  const games = ownedGames(owned);
  const kept = await supabaseAdmin.rpc("save_steam_library", { _user: userId, _games: games ?? [], _wishlist: wishlistApps(wishlist) });
  if (kept.error) {
    console.error("steam library save failed", kept.error.message);
    return { ok: false, reason: "unavailable" };
  }
  // Newly added games get their real pictures straight away instead of a stand-in illustration.
  await fillSteamArtwork(userId, 1000);
  await fillGameGenres(300);
  const player = playerSummary(summary);
  const updated = await supabaseAdmin.from("steam_links").update({
    persona_name: player.name,
    avatar_url: player.avatar,
    library_status: games === null ? "private" : "ok",
    owned_total: games?.length ?? 0,
    synced_at: new Date().toISOString(),
  }).eq("user_id", userId);
  if (updated.error) return { ok: false, reason: "unavailable" };
  return { ok: true, kept: kept.data ?? 0 };
}

function playerSummary(payload: unknown): { name: string; avatar: string | null } {
  const empty = { name: "", avatar: null };
  if (typeof payload !== "object" || payload === null) return empty;
  const response = (payload as Record<string, unknown>)["response"];
  if (typeof response !== "object" || response === null) return empty;
  const players = (response as Record<string, unknown>)["players"];
  const first: unknown = Array.isArray(players) ? players[0] : null;
  if (typeof first !== "object" || first === null) return empty;
  const player = first as Record<string, unknown>;
  const name = typeof player["personaname"] === "string" ? player["personaname"].slice(0, 64) : "";
  const avatar = typeof player["avatarmedium"] === "string" && player["avatarmedium"].startsWith("https://") ? player["avatarmedium"] : null;
  return { name, avatar };
}
