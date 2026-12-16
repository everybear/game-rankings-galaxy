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
- Publishing access = `writer` role in user_roles, granted by signup trigger to the first user or emails in team_invites. Why: only the team may publish.
- Cover images are pasted links; public storage buckets are blocked in this workspace.
- Article pages are /articles/$slug, ranked lists rendered from `entries`. Why: listicle-first site.
- Visual style: dark background, acid-green primary, magenta secondary, Anton display + Inter body. Why: chosen gaming-editorial look.
- Public sitemap uses explicit route staticData decisions and published article slugs with a publishable-key client. Why: exclude private pages and drafts without bypassing RLS.
- Community features (game catalogue, diary logs, lists, follows, blocks, reports) live in Cloud tables read through src/lib/community.ts query options under the ["community", ...] key; diary and moderation pages sit under _authenticated. Why: one cache prefix to invalidate, RLS decides visibility.
- Diary entries and lists default to private and public profiles are opt-in via community_members. Why: owner's privacy requirement for a Latvia/EU launch.
- Game and article cards are typographic components, never third-party images; stored cover links are not rendered. Why: no artwork without verified free-use rights.
- Rules for what members may save (ratings, usernames, privacy defaults) are zod schemas in src/lib/community.ts with tests in src/test/community-rules.test.ts. Why: one place to change and check them.
