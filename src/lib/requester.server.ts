import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";

/**
 * A scrambled, non-reversible marker for whoever sent this request, used only to limit
 * repeat submissions. The network address itself is never stored. Null when it is unknown.
 */
export async function requesterHash(): Promise<string | null> {
  const ip = getRequestHeader("cf-connecting-ip") ?? getRequestIP({ xForwardedFor: true });
  const salt = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!ip || !salt) return null;
  return scramble(`${salt}:${ip.trim()}`);
}

/**
 * The same kind of marker for a verified signed-in account, so its own limit follows the account
 * and never depends on who else shares its network. Null when it cannot be made.
 */
export async function accountMarker(accountId: string): Promise<string | null> {
  const salt = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!salt) return null;
  return scramble(`${salt}:account:${accountId}`);
}

async function scramble(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
