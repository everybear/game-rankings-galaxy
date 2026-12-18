import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";

/**
 * A scrambled, non-reversible marker for whoever sent this request, used only to limit
 * repeat submissions. The network address itself is never stored. Null when it is unknown.
 */
export async function requesterHash(): Promise<string | null> {
  const ip = getRequestHeader("cf-connecting-ip") ?? getRequestIP({ xForwardedFor: true });
  const salt = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!ip || !salt) return null;
  const bytes = new TextEncoder().encode(`${salt}:${ip.trim()}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
