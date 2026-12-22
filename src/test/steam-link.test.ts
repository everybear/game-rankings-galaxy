import { describe, expect, it } from "vitest";
import { idBatches } from "@/lib/community";
import {
  STEAM_CALLBACK_PATH, STEAM_OPENID, claimedSteamId, linkOrigin, mayRefreshSteam, ownedGames, playtimeLabel, readToken,
  signToken, steamCheckBody, steamConfirmed, steamListGap, steamLoginUrl, steamNote, wishlistApps,
} from "@/lib/steam-link-rules";

const origin = "https://gameode.net";
const state = "abc.def";
const steamId = "76561198000000001";
function answer(change: Record<string, string> = {}) {
  return new URLSearchParams({
    state,
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "id_res",
    "openid.op_endpoint": STEAM_OPENID,
    "openid.claimed_id": `https://steamcommunity.com/openid/id/${steamId}`,
    "openid.identity": `https://steamcommunity.com/openid/id/${steamId}`,
    "openid.return_to": `${origin}${STEAM_CALLBACK_PATH}?state=${state}`,
    "openid.response_nonce": "2026-12-22T14:00:00Zxyz",
    "openid.assoc_handle": "1234567890",
    "openid.signed": "signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle",
    "openid.sig": "c2ln",
    ...change,
  });
}

describe("Steam sign-in", () => {
  it("starts only from gameode's own addresses", () => {
    expect(linkOrigin("https://gameode.net")).toBe("https://gameode.net");
    expect(linkOrigin("https://www.gameode.net")).toBe("https://www.gameode.net");
    expect(linkOrigin("https://id-preview--a57fbcaa-4a0d-5afc-a2cb-122502f662ff.lovable.app")).not.toBeNull();
    expect(linkOrigin("https://evil.lovable.app")).toBeNull();
    expect(linkOrigin("https://gameode.net.evil.com")).toBeNull();
    expect(linkOrigin("http://gameode.net")).toBeNull();
  });

  it("sends the reader to Steam's own sign-in page and back to our callback", () => {
    const url = new URL(steamLoginUrl(origin, state));
    expect(url.origin + url.pathname).toBe("https://steamcommunity.com/openid/login");
    expect(url.searchParams.get("openid.realm")).toBe(origin);
    expect(url.searchParams.get("openid.return_to")).toBe(`${origin}/api/public/steam/callback?state=${state}`);
  });

  it("reads the Steam account number only from an answer meant for this sign-in", () => {
    expect(claimedSteamId(answer(), origin, state)).toBe(steamId);
    expect(claimedSteamId(answer({ "openid.op_endpoint": "https://evil.example/openid/login" }), origin, state)).toBeNull();
    expect(claimedSteamId(answer({ "openid.claimed_id": `https://evil.example/openid/id/${steamId}` }), origin, state)).toBeNull();
    expect(claimedSteamId(answer({ "openid.claimed_id": `https://steamcommunity.com/openid/id/${steamId}/extra` }), origin, state)).toBeNull();
    expect(claimedSteamId(answer({ "openid.identity": "https://steamcommunity.com/openid/id/76561198000000002" }), origin, state)).toBeNull();
    expect(claimedSteamId(answer({ "openid.return_to": `https://evil.example${STEAM_CALLBACK_PATH}?state=${state}` }), origin, state)).toBeNull();
    expect(claimedSteamId(answer(), origin, "another.state")).toBeNull();
    expect(claimedSteamId(answer({ "openid.signed": "signed,op_endpoint,identity,return_to,response_nonce,assoc_handle" }), origin, state)).toBeNull();
    expect(claimedSteamId(answer({ "openid.mode": "cancel" }), origin, state)).toBeNull();
  });

  it("refuses an answer that repeats a value, so another Steam account cannot be slipped in", () => {
    for (const field of ["openid.claimed_id", "openid.identity"]) {
      const front = new URLSearchParams([[field, "https://steamcommunity.com/openid/id/76561198000000002"], ...answer()]);
      expect(claimedSteamId(front, origin, state)).toBeNull();
      const back = answer();
      back.append(field, "https://steamcommunity.com/openid/id/76561198000000002");
      expect(claimedSteamId(back, origin, state)).toBeNull();
    }
  });

  it("asks Steam to confirm the answer and accepts only a clear yes", () => {
    const body = steamCheckBody(answer());
    expect(body.get("openid.mode")).toBe("check_authentication");
    expect(body.get("openid.sig")).toBe("c2ln");
    expect(body.has("state")).toBe(false);
    expect(steamConfirmed("ns:http://specs.openid.net/auth/2.0\nis_valid:true\n")).toBe(true);
    expect(steamConfirmed("ns:http://specs.openid.net/auth/2.0\nis_valid:false\n")).toBe(false);
    expect(steamConfirmed("not_is_valid:true")).toBe(false);
  });

  it("accepts only its own unexpired, unchanged tokens", async () => {
    const now = 1_000_000;
    const token = await signToken({ k: "code", u: "user-1", s: steamId, e: now + 1000 }, "secret-a");
    expect(await readToken(token, "secret-a", now)).toEqual({ k: "code", u: "user-1", s: steamId, e: now + 1000 });
    expect(await readToken(token, "secret-a", now + 1000)).toBeNull();
    expect(await readToken(token, "secret-b", now)).toBeNull();
    const forged = btoa(JSON.stringify({ k: "code", u: "user-2", s: steamId, e: now + 1000 })).replace(/=+$/, "");
    expect(await readToken(`${forged}.${token.split(".")[1]}`, "secret-a", now)).toBeNull();
    expect(await readToken("nonsense", "secret-a", now)).toBeNull();
  });
});

describe("Steam library", () => {
  it("reads owned games, and tells a private library from an empty one", () => {
    expect(ownedGames({ response: { game_count: 2, games: [{ appid: 620, playtime_forever: 845 }, { appid: 400 }, { appid: -1 }, { appid: "x" }] } })).toEqual([{ a: 620, m: 845 }, { a: 400, m: 0 }]);
    expect(ownedGames({ response: {} })).toBeNull();
    expect(ownedGames({ response: { game_count: 0, games: [] } })).toEqual([]);
    expect(wishlistApps({ response: { items: [{ appid: 1145360, priority: 1 }, { appid: 0 }] } })).toEqual([1145360]);
    expect(wishlistApps({ response: {} })).toEqual([]);
  });

  it("carries Steam's own title so a missing game can be added to the directory", () => {
    expect(ownedGames({ response: { games: [{ appid: 620, name: "  Portal 2 ", playtime_forever: 5 }, { appid: 400, name: "" }, { appid: 7, name: 12 }] } })).toEqual([{ a: 620, m: 5, n: "Portal 2" }, { a: 400, m: 0 }, { a: 7, m: 0 }]);
  });

  it("stops offering the Steam list once it holds every owned game or is full", () => {
    expect(steamListGap(null, ["a", "b"], 2000)).toEqual({ missing: 2, room: 2000 });
    expect(steamListGap(["a", "b", "x"], ["a", "b"], 2000)).toEqual({ missing: 0, room: 1997 });
    expect(steamListGap(["a"], ["a", "b", "b"], 2000)).toEqual({ missing: 1, room: 1999 });
    expect(steamListGap(["a", "b"], ["c"], 2)).toEqual({ missing: 1, room: 0 });
  });

  it("loads a 2,000-game list in requests of at most 100 games", () => {
    const ids = Array.from({ length: 2000 }, (_, i) => `id-${i}`);
    const batches = idBatches([...ids, "id-0"]);
    expect(batches.map((b) => b.length)).toEqual(Array.from({ length: 20 }, () => 100));
    expect(batches.flat()).toEqual(ids);
    expect(idBatches([])).toEqual([]);
  });

  it("describes a game for its owner", () => {
    expect(steamNote({ app_id: 620, owned: true, wishlisted: false, playtime_minutes: 845 })).toBe("In your Steam library · 14 hours played");
    expect(steamNote({ app_id: 620, owned: true, wishlisted: true, playtime_minutes: 0 })).toBe("In your Steam library · not played yet");
    expect(steamNote({ app_id: 620, owned: false, wishlisted: true, playtime_minutes: 0 })).toBe("On your Steam wishlist");
    expect(steamNote({ app_id: 620, owned: true, wishlisted: false, playtime_minutes: 845 }, true)).toBe("In your Steam library");
    expect(steamNote(undefined)).toBeNull();
    expect(playtimeLabel(30)).toBe("under an hour played");
    expect(playtimeLabel(60)).toBe("1 hour played");
  });

  it("limits how often a reader can refresh from Steam", () => {
    const now = Date.parse("2026-12-22T14:00:00Z");
    expect(mayRefreshSteam(null, now)).toBe(true);
    expect(mayRefreshSteam("2026-12-22T13:59:00Z", now)).toBe(false);
    expect(mayRefreshSteam("2026-12-22T13:58:00Z", now)).toBe(true);
  });
});
