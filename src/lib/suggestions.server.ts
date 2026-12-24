import { notifyOwner } from "@lovable.dev/email-js";
import { optionalAccountId } from "./achievement-account.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { DAILY_SUGGESTION_LIMIT, exactTitlePattern, sameGame, type GameSuggestion, type SuggestionResult } from "./suggestion-rules";

type DirectoryGame = { id: string; title: string };

/**
 * The public directory game a suggestion names: the one the reader picked, else one with exactly this title.
 * A failed lookup never blocks the suggestion; the editor then sees it as a game to add.
 */
async function directoryGame(input: GameSuggestion): Promise<DirectoryGame | null> {
  const games = () => supabaseAdmin.from("games").select("id, title").eq("active", true).not("directory_approved_at", "is", null);
  if (input.gameId) {
    const picked = await games().eq("id", input.gameId).maybeSingle();
    if (picked.error) console.error("suggestion game lookup failed", picked.error.message);
    if (picked.data) return picked.data;
  }
  const named = await games().ilike("title", exactTitlePattern(input.title)).order("id").limit(1);
  if (named.error) console.error("suggestion title lookup failed", named.error.message);
  return named.data?.[0] ?? null;
}

/** The reader's own gameode username, shown next to an approved game; empty when they have not chosen one. */
export async function usernameOf(account: string): Promise<string> {
  const member = await supabaseAdmin.from("community_members").select("username").eq("user_id", account).maybeSingle();
  if (member.error) console.error("suggestion username lookup failed", member.error.message);
  return member.data?.username ?? "";
}

export async function saveGameSuggestion(input: GameSuggestion): Promise<SuggestionResult> {
  // Automated form fillers complete the hidden field; pretend it worked and store nothing.
  if (input.website) return { ok: true };

  // Suggesting needs a signed-in reader account, verified here and never taken from the browser.
  const account = await optionalAccountId();
  if (!account) return { ok: false, reason: "signin" };

  const { data: article, error } = await supabaseAdmin
    .from("articles")
    .select("id, title, entries, published")
    .eq("id", input.articleId)
    .maybeSingle();
  if (error) {
    console.error("suggestion lookup failed", error.message);
    return { ok: false, reason: "unavailable" };
  }
  if (!article?.published) return { ok: false, reason: "unavailable" };

  // The directory's spelling of the name is the one saved, so the approved game matches its directory page.
  const game = await directoryGame(input);
  const title = game?.title ?? input.title;

  const entries = Array.isArray(article.entries) ? article.entries : [];
  const listed = entries.some((e) => {
    if (typeof e !== "object" || e === null || Array.isArray(e)) return false;
    const entryTitle = e["title"];
    return typeof entryTitle === "string" && sameGame(entryTitle, title);
  });
  if (listed) return { ok: false, reason: "listed" };

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  // The limit counts the caller's own account only.
  const today = await supabaseAdmin.from("game_suggestions").select("id", { count: "exact", head: true }).gte("created_at", dayAgo).eq("user_id", account);
  if (today.error) {
    console.error("suggestion limit check failed", today.error.message);
    return { ok: false, reason: "unavailable" };
  }
  if ((today.count ?? 0) >= DAILY_SUGGESTION_LIMIT) return { ok: false, reason: "limit" };

  const suggestedBy = await usernameOf(account);
  const suggestionId = crypto.randomUUID();
  const { error: saveError } = await supabaseAdmin.from("game_suggestions").insert({
    id: suggestionId,
    article_id: input.articleId,
    title,
    game_id: game?.id ?? null,
    platforms: "",
    reason: "",
    store_url: "",
    suggested_by: suggestedBy,
    device: input.device,
    user_id: account,
  });
  if (saveError) {
    // Someone already suggested this game for this list. Waiting suggestions are for editors only,
    // so the reader gets the usual thanks instead of learning what others sent.
    if (saveError.code === "23505") return { ok: true };
    console.error("suggestion save failed", saveError.message);
    return { ok: false, reason: "unavailable" };
  }
  // Email only a newly saved suggestion, never a honeypot, duplicate or limited request.
  // Notification failure must not undo the reader's submission.
  await notifyOwner(
    {
      subject: "New gameode game suggestion",
      text: `A reader suggested a game for ${article.title}.\n\nGame: ${title}\n${game ? "Already in the game directory." : "Not in the game directory yet: approving it needs its store page."}\nSuggested by: ${suggestedBy || "a reader"}\n\nReview in your dashboard: https://gameode.net/dashboard`,
    },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `game-suggestion-${suggestionId}` },
  );
  return { ok: true };
}
