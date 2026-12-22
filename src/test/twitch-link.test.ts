import { describe, expect, it } from "vitest";
import { randomTwitchVerifier, readTwitchToken, signTwitchToken, twitchChallenge, twitchIdentity, twitchLoginUrl, twitchOrigin, type TwitchToken } from "@/lib/twitch-link-rules";

const secret = "test-only-signing-secret-not-used-in-production";
const userId = "123e4567-e89b-42d3-a456-426614174000";
const state: TwitchToken = { k: "state", u: userId, o: "https://gameode.net", b: "/me", v: "a".repeat(43), e: 2_000 };

describe("direct Twitch linking", () => {
  it("allows only gameode and local development return addresses", () => {
    expect(twitchOrigin("https://gameode.net")).toBe("https://gameode.net");
    expect(twitchOrigin("https://www.gameode.net")).toBe("https://www.gameode.net");
    expect(twitchOrigin("http://localhost:8080")).toBe("http://localhost:8080");
    expect(twitchOrigin("https://example.com")).toBeNull();
  });

  it("uses Twitch's code flow with PKCE and no extra data permissions", async () => {
    const challenge = await twitchChallenge("a".repeat(43));
    const url = new URL(twitchLoginUrl("client-id", "https://gameode.net", "signed-state", challenge));
    expect(url.origin + url.pathname).toBe("https://id.twitch.tv/oauth2/authorize");
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("scope")).toBe("");
    expect(url.searchParams.get("redirect_uri")).toBe("https://gameode.net/api/public/twitch/callback");
  });

  it("round-trips a signed state tied to the starting account", async () => {
    const signed = await signTwitchToken(state, secret);
    expect(await readTwitchToken(signed, secret, 1_000)).toEqual(state);
  });

  it("rejects a changed or expired sign-in result", async () => {
    const signed = await signTwitchToken(state, secret);
    expect(await readTwitchToken(`${signed}x`, secret, 1_000)).toBeNull();
    expect(await readTwitchToken(signed, secret, 2_000)).toBeNull();
  });

  it("creates a PKCE verifier of the required length", () => {
    expect(randomTwitchVerifier()).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
  });

  it("accepts only Twitch's basic user shape", () => {
    expect(twitchIdentity({ data: [{ id: "12345", login: "pixelgamer", display_name: "Pixel Gamer", email: "not-saved@example.com" }] })).toEqual({ id: "12345", login: "pixelgamer", displayName: "Pixel Gamer" });
    expect(twitchIdentity({ data: [{ id: "not-a-number", login: "pixelgamer" }] })).toBeNull();
  });
});
