<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Articles live in the Cloud `articles` table (ranked games in `entries` jsonb); writers edit them at /dashboard and /write/$id under _authenticated. Why: team publishes without developer help.
- Team permissions are separate roles in user_roles: `writer` (drafts), `publisher` (publish and change published lists), `team_manager` (team and permissions); RLS on `articles` enforces them, and managers change them only through the `team_members`, `set_team_permission` and `add_team_member` RPCs (src/components/TeamAccess.tsx). Signup trigger grants only an invite's flags; `has_role` answers only for the caller. Why: owner controls what each teammate may do from the dashboard.
- Cover images are pasted links; public storage buckets are blocked in this workspace.
- Article pages are /articles/$slug, ranked lists rendered from `entries`. Why: listicle-first site.
- Visual style: dark background, acid-green primary, magenta secondary, Anton display + Inter body. Why: chosen gaming-editorial look.
- Public sitemap uses explicit route staticData decisions and published article slugs with a publishable-key client. Why: exclude private pages and drafts without bypassing RLS.
- Community features (game catalog, diary logs, lists, follows, blocks, reports) live in Cloud tables read through src/lib/community.ts query options under the ["community", ...] key; diary and moderation pages sit under _authenticated. Why: one cache prefix to invalidate, RLS decides visibility.
- Diary entries and lists default to private and public profiles are opt-in via community_members. Why: owner's privacy requirement for a Latvia/EU launch.
- Game images are hotlinked from official stores (Steam app id or `image_url` on games and entries), never copied or stored; src/lib/stores.ts resolves images, platform labels and affiliate status, with original artwork as fallback. Tall covers missing at Steam's standard address are saved in `games.cover_url`; store art is shown whole with `FittedArt` (src/components/GameArt.tsx), never cropped to fit a box; the one exception is a tall browse card zooming a wide picture toward its center by the per-game `games.cover_zoom` and `games.cover_focus` (read through `useCoverZoom`; on Steam's generated tall pictures the zoom targets the banner band, `bandZoomStyle`), which the team sets only after checking that no text is cut. Why: each game's image and purchase link must come from its appropriate store.
- Store links live per list entry in `entries[].store_url`; non-Steam links render as affiliate links with a disclosure. Why: Steam links get swapped for affiliate links later without code changes.
- Reader ratings inside lists need a signed-in account: `article_ratings` is written only by the rateEntry server function (service role, verifies the account before any read, validates the entry) and read only through the `article_scores` aggregate. Why: owner chose verified raters over open rating, without exposing individual votes.
- `communityOpen` in src/lib/launch.ts gates the diary, feed, follows and moderation only; reader accounts (/auth, /me, /members/$username, hearts, own lists) are open, and `accountHome` sends writers to /dashboard, readers to /me. Why: owner opened reader accounts before Phase 2; writing stays invite-only.
- Rules for what members may save (ratings, usernames, privacy defaults) are zod schemas in src/lib/community.ts with tests in src/test/community-rules.test.ts. Why: one place to change and check them.
- Decorative effects (`neon-frame`, `neon-text`, `ticker-track`, custom cursors from public/cursor*.png, unlayered so they beat Tailwind cursor classes) are utilities in src/styles.css that honor reduced-motion and fine-pointer checks. Why: one place to tune or switch off the effects.
- The `games` table is filled from published list entries by the `sync_list_games` trigger on `articles` (deduped by Steam app id, else title); a game's lists come from the `game_lists` RPC, and /games pages and filters in the database via `gamesPageQuery`. Why: every listed game gets a page that links back to all its lists, without writers maintaining a catalog.
- Long per-game reviews live in `articles.reviews` (jsonb keyed by entry title), merged into entries by `withReviews` and split back by `splitReviews` in src/lib/articles.ts; list queries select `listColumns`, which leaves reviews out. Why: reviews total megabytes, so only a list's own page may load them.
- Team activity is an append-only, manager-only Cloud audit feed written by article/invite triggers and the team-permission RPCs, never by browser inserts. Why: the owner needs a trustworthy record of list and access changes.
- List pages order entries with `rankByReaders` (src/lib/ranking.ts) from `article_scores`; the suggestion form lives on its own page /articles/$slug/suggest, and suggestions go through the `suggestGame` server function into `game_suggestions` and reach a list only via the publisher-only `review_game_suggestion` RPC. Why: the stored `entries` order stays the editors' order, and nothing a reader sends appears unapproved.
- Game suggestions need a server-verified reader account and are limited per account. Anonymous writes (privacy requests) are limited per sender with `requesterHash` (src/lib/requester.server.ts), never by an id the browser sends; answers never reveal what others sent (see src/lib/AGENTS.md). Why: browser-chosen ids are trivially rotated.
- The list editor saves only if `articles.updated_at` still matches the loaded version; on a mismatch it merges games added meanwhile with `mergeAddedGames` and asks to save again. Why: approvals and teammates change `entries` while a writer has the list open.
- /privacy describes everything the site records; update it in the same change as any new data collection, third-party script or embed. Why: Latvia/EU launch.
- Broken game images are found by `runImageCheck` (src/lib/image-check.server.ts), run in batches by the hourly schedule on /api/public/image-check and by the writers' dashboard button; it resolves addresses with the same src/lib/stores.ts functions the pages use and records results in `image_checks`, which only it writes. Why: one request cannot test every image, and the check must test exactly what readers load.

- Directory additions use `add_directory_game` atomically with permissions and list versions; `directory_list_candidates` suggests matches. Why: protect unchecked lists and concurrent edits.
- The phone app lives in expo/ and reads and writes only through operations under src/routes/api/public/ (shapes in src/lib/api-schemas/phone.ts, row mapping in src/lib/phone-api.ts), which run as the caller so the same RLS applies; it is dark-only, shows no ads, and shows only editorial content and the member's own data. Why: installed app builds depend on those shapes, and other members' content would need report and block tools first.
- Private per-account preferences (the dashboard color) live in `profile_settings`, readable and writable only by their owner; `profiles` holds only what other people may read, and its old `dashboard_accent` column is deprecated and frozen. Why: writer profiles are public, so anything private needs its own table.
- Games awaiting approval are readable only by writers and by the member holding them (`private.own_game_ids()` in the `games` read policy); members may favorite or list only games `private.may_hold_game` allows; database triggers pin `articles.author_id`, stamp `articles.published_at` (set when a list goes live, whatever the browser sends), `favorite_games.created_at`, `favorite_lists.created_at`, `community_lists.updated_at` and `community_reports.created_at`; editors may update only `community_reports.resolved`; `privacy_requests` is read only through `privacy_requests_for_team`; only writers write `profile_settings`. Why: browsers must not choose authorship, timestamps or report details.
- A game's "how you play" facts are `games.play_tags`, saved only from its official Steam store categories (`steamPlayTags` in src/lib/play-tags.ts) and shown by `PlayTags`; list pages load their entries' catalog games in the loader so game-page links and the ItemList/VideoGame details (src/lib/structured-data.ts, which never claims a rating) are in the server HTML. Why: practical facts must be verified, and search engines must see the list-to-game links.
