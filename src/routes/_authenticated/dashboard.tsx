import { useEffect, useState, type CSSProperties } from "react";
import { createFileRoute, Link, Navigate, useHydrated, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, FilePenLine, Plus, Search, Settings2, UserCog } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { communityOpen } from "@/lib/launch";
import { formatDate } from "@/lib/articles";
import { canChangeList, myAccessQuery } from "@/lib/writer";
import { dashboardFilters, dashboardListsQuery, dashboardStatsQuery } from "@/lib/dashboard";
import { inkColor } from "@/lib/rich-text";
import { TeamAccess } from "@/components/TeamAccess";
import { TeamActivity } from "@/components/TeamActivity";
import { SuggestionQueue } from "@/components/SuggestionQueue";
import { PrivacyRequests } from "@/components/PrivacyRequests";
import { ImageHealth } from "@/components/ImageHealth";
import { DirectoryGames } from "@/components/DirectoryGames";
import { ContactMessages } from "@/components/ContactMessages";
import { ReaderProfile } from "@/components/ReaderProfile";
import { contactCountQuery } from "@/lib/contact";
import { MemberMonitor } from "@/components/MemberMonitor";

export const Route = createFileRoute("/_authenticated/dashboard")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { q?: string | undefined; tab?: string | undefined; sort?: string | undefined; page?: number | undefined } => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
    ...(typeof s["tab"] === "string" ? { tab: s["tab"] } : {}),
    ...(typeof s["sort"] === "string" ? { sort: s["sort"] } : {}),
    ...(s["page"] !== undefined && Number.isFinite(Number(s["page"])) ? { page: Number(s["page"]) } : {}),
  }),
  head: () => ({ meta: [{ title: "Writer dashboard — gameode" }, { name: "description", content: "Your writing home: find a draft, shape your next game list and work with the gameode team." }, { property: "og:title", content: "Writer dashboard — gameode" }, { property: "og:description", content: "Your writing home: find a draft, shape your next game list and work with the gameode team." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Dashboard,
});

const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-border px-4 py-2 text-sm font-bold hover:border-dash";

function Dashboard() {
  const { userId } = Route.useRouteContext();
  const search = Route.useSearch();
  const f = dashboardFilters(search);
  const navigate = Route.useNavigate();
  const globalNavigate = useNavigate();
  const hydrated = useHydrated();
  const qc = useQueryClient();
  const me = useQuery(myAccessQuery(userId));
  const isWriter = me.data?.isWriter ?? false;
  const showDirectory = search.tab === "directory";
  const showMessages = search.tab === "messages";
  const showProfile = search.tab === "profile";
  const showMembers = search.tab === "members";
  const showLists = !showDirectory && !showMessages && !showProfile && !showMembers;
  const stats = useQuery({ ...dashboardStatsQuery(userId), enabled: isWriter && showLists });
  const lists = useQuery({ ...dashboardListsQuery(userId, f), enabled: isWriter && showLists });
  const [text, setText] = useState(search.q ?? "");
  useEffect(() => { setText(search.q ?? ""); }, [search.q]);
  const access = { isWriter, canPublish: me.data?.canPublish ?? false, canManageTeam: me.data?.canManageTeam ?? false };
  const contactCount = useQuery({ ...contactCountQuery(), enabled: access.canManageTeam });
  const accent = inkColor(me.data?.dashboardAccent);
  async function signOut() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    globalNavigate({ to: "/auth", replace: true });
  }
  const pages = lists.data?.pages ?? 1;
  const tabs = [{ value: "all", title: "All lists" }, { value: "drafts", title: "Drafts" }, { value: "published", title: "Published" }, { value: "mine", title: "My lists" }] as const;

  if (me.isPending) return <p className="p-12 text-center text-muted-foreground">Opening your workspace…</p>;
  if (me.error) return <p role="alert" className="p-12 text-center">Your team access could not be loaded. Please refresh.</p>;
  // The workspace is for invited writers only; reader accounts go to their own page.
  if (!isWriter) return <Navigate to="/me" replace />;

  return (
    <div data-testid="writer-workspace" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10" style={{ "--dash-accent": accent.token } as CSSProperties}>
      <header className="rounded-sm border border-border border-t-2 border-t-dash bg-card/60 p-5 sm:p-8">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-dash">gameode / writer workspace</p>
            <h1 className="mt-3 break-words font-display text-3xl uppercase sm:text-5xl">Hey, {me.data?.displayName || "gamer"}.</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Good lists start with strong opinions. Pick up a draft, sharpen a recommendation, or make something new.</p>
          </div>
          <button disabled={!hydrated} onClick={signOut} className="min-h-11 shrink-0 text-xs text-muted-foreground underline">Sign out</button>
        </div>
        {isWriter && <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/write/$id" params={{ id: "new" }} className={`${action} border-dash bg-dash text-primary-foreground`}><Plus aria-hidden="true" className="size-4" />New list</Link>
          <Link to="/editorial" className={action}><BookOpen aria-hidden="true" className="size-4" />Read the site</Link>
          <Link to="/profile" className={action}><UserCog aria-hidden="true" className="size-4" />Profile settings</Link>
        </div>}
      </header>
      {!isWriter ? <p className="mt-8 rounded-sm border border-border p-6 text-muted-foreground">You're signed in, but you don't have writing access yet. Ask whoever manages the team to add you.</p> : <>
        <nav aria-label="Workspace tabs" className="mt-7 flex flex-wrap gap-2">
          <Link from={Route.fullPath} to="." search={{}} aria-current={showLists ? "page" : undefined} className={`${action} ${showLists ? "border-dash text-dash" : "text-muted-foreground"}`}>Game lists</Link>
          <Link from={Route.fullPath} to="." search={{ tab: "directory" }} aria-current={showDirectory ? "page" : undefined} className={`${action} ${showDirectory ? "border-dash text-dash" : "text-muted-foreground"}`}>Game directory</Link>
          <Link from={Route.fullPath} to="." search={{ tab: "profile" }} aria-current={showProfile ? "page" : undefined} className={`${action} ${showProfile ? "border-dash text-dash" : "text-muted-foreground"}`}>My profile</Link>
          {access.canManageTeam && <Link from={Route.fullPath} to="." search={{ tab: "members" }} aria-current={showMembers ? "page" : undefined} className={`${action} ${showMembers ? "border-dash text-dash" : "text-muted-foreground"}`}>Members</Link>}
          {access.canManageTeam && <Link from={Route.fullPath} to="." search={{ tab: "messages" }} aria-current={showMessages ? "page" : undefined} className={`${action} ${showMessages ? "border-dash text-dash" : "text-muted-foreground"}`}>Messages{(contactCount.data ?? 0) > 0 && <span className="rounded-sm bg-secondary px-2 py-1 text-xs text-secondary-foreground">{contactCount.data} new</span>}</Link>}
        </nav>
        {showLists && <div aria-label="Your writing at a glance" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tabs.map((tab) => <Link key={tab.value} from={Route.fullPath} to="." search={{ tab: tab.value }} className="group rounded-sm border border-border bg-card/40 p-4 transition hover:border-dash">
            <p className="font-display text-3xl text-dash">{stats.data?.[tab.value] ?? "—"}</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-foreground">{tab.title}</p>
          </Link>)}
        </div>
        }
        {contactCount.error && access.canManageTeam && <p role="alert" className="mt-2 text-sm text-destructive">New-message count could not be loaded. Open Messages to try again.</p>}
        {showLists && stats.error && <p role="alert" className="mt-2 text-sm text-destructive">List counts could not be loaded. Refresh to try again.</p>}
        {showMembers ? access.canManageTeam ? <MemberMonitor userId={userId} search={(search.q ?? "").trim().slice(0, 200)} page={Math.max(1, Math.min(1000000, Math.floor(search.page ?? 1)))} /> : <p className="mt-6">Members are only available to team managers.</p> : showMessages ? access.canManageTeam ? <ContactMessages page={Math.max(1, Math.floor(search.page ?? 1))} /> : <p className="mt-6">Contact messages are only available to team managers.</p> : showDirectory ? <DirectoryGames userId={userId} canPublish={access.canPublish} page={Math.max(1, Math.floor(search.page ?? 1))} /> : showProfile ? <ReaderProfile userId={userId} displayName={me.data?.displayName ?? ""} steamBack="/dashboard" /> : <>
        <section aria-labelledby="lists-heading" className="mt-9">
          <h2 id="lists-heading" className="font-display text-2xl uppercase">Your next edit</h2>
          <p className="mt-1 text-sm text-muted-foreground">All team lists in one place. Your own work is one tap away.</p>
          <nav aria-label="List views" className="mt-5 flex flex-wrap gap-2">
            {tabs.map((tab) => <Link key={tab.value} from={Route.fullPath} to="." search={(prev) => ({ ...prev, tab: tab.value, page: undefined })} aria-current={f.tab === tab.value ? "page" : undefined}
              className={`${action} ${f.tab === tab.value ? "border-dash bg-dash/10 text-dash" : "text-muted-foreground"}`}>{tab.title}</Link>)}
          </nav>
          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
            <form onSubmit={(e) => { e.preventDefault(); navigate({ to: ".", search: (prev) => ({ ...prev, q: text.trim() || undefined, page: undefined }) }); }} className="flex min-w-0 gap-2">
              <label className="min-w-0 grow"><span className="sr-only">Find a list</span><input type="search" disabled={!hydrated} value={text} onChange={(e) => setText(e.target.value)} placeholder="Find a list by title…" className="h-11 w-full rounded-sm border border-input bg-background px-3 text-sm outline-hidden focus:border-dash" /></label>
              <button disabled={!hydrated} className={`${action} px-3`} aria-label="Search lists"><Search aria-hidden="true" className="size-4" /></button>
            </form>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">Sort by<select aria-label="Sort lists" disabled={!hydrated} value={f.sort} onChange={(e) => { const sort = e.target.value; navigate({ to: ".", search: (prev) => ({ ...prev, sort, page: undefined }) }); }} className="h-11 min-w-0 grow rounded-sm border border-input bg-background px-3 text-sm text-foreground"><option value="recent">Recently edited</option><option value="title">Title A–Z</option></select></label>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p role="status" className="text-xs text-muted-foreground">{lists.isPending ? "Finding your lists…" : `${lists.data?.total ?? 0} lists · Page ${Math.min(f.page, pages)} of ${pages}`}</p>
            {(f.q || f.tab !== "all" || f.sort !== "recent") && <Link from={Route.fullPath} to="." search={{}} className="min-h-11 content-center text-xs underline">Clear filters</Link>}
          </div>
          {lists.error ? <p role="alert" className="rounded-sm border border-border p-5 text-sm">Your lists could not be loaded. Refresh to try again.</p> : lists.isPending ? <div className="mt-3 rounded-sm border border-border p-6 text-muted-foreground">Opening your lists…</div> : lists.data?.rows.length ?
            <ul className="mt-3 divide-y divide-border rounded-sm border border-border bg-card/30">
              {lists.data.rows.map((a) => <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 sm:p-5">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs"><span className={`rounded-sm border px-2 py-1 font-bold ${a.published ? "border-primary/30 text-primary" : "border-secondary/40 text-secondary"}`}>{a.published ? "Published" : "Draft"}</span><span className="text-muted-foreground">{a.category}</span></div>
                  <Link to="/write/$id" params={{ id: a.id }} className="break-words text-base font-bold text-foreground visited:text-foreground sm:text-lg">{a.title}</Link>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{a.byline || "gameode team"} · Edited {formatDate(a.updated_at)}</p>
                  {a.published && <Link to="/articles/$slug" params={{ slug: a.slug }} className="mt-2 inline-block min-h-6 text-xs underline">Open published list</Link>}
                </div>
                <Link to="/write/$id" params={{ id: a.id }} className={`${action} border-dash/40 text-dash`}><FilePenLine aria-hidden="true" className="size-4" />{canChangeList(access, a.published) ? "Edit" : "View"}</Link>
              </li>)}
            </ul> : <div className="mt-3 rounded-sm border border-dashed border-border p-8 text-center"><h3 className="font-display text-xl uppercase">{f.q ? "No lists match" : f.tab === "drafts" ? "A clean slate" : "Nothing here yet"}</h3><p className="mt-2 text-sm text-muted-foreground">{f.q ? "Try another title or clear the filters." : "Start a new list and give your next recommendation a home."}</p><Link to="/write/$id" params={{ id: "new" }} className={`${action} mt-4`}>New list</Link>{f.page > pages && <Link from={Route.fullPath} to="." search={(prev) => ({ ...prev, page: pages })} className={`${action} ml-2 mt-4`}>Last page</Link>}</div>}
          {pages > 1 && <nav aria-label="Writer list pages" className="mt-4 flex items-center justify-between gap-3">
            {f.page > 1 ? <Link from={Route.fullPath} to="." search={(prev) => ({ ...prev, page: Math.max(1, f.page - 1) })} className={action}>Previous</Link> : <span />}
            <span className="text-xs text-muted-foreground">Page {Math.min(f.page, pages)} of {pages}</span>
            {f.page < pages ? <Link from={Route.fullPath} to="." search={(prev) => ({ ...prev, page: f.page + 1 })} className={action}>Next</Link> : <span />}
          </nav>}
          {!access.canPublish && <p className="mt-4 text-sm text-muted-foreground">You can edit drafts. Published lists need a teammate with publishing access.</p>}
        </section>
        <section aria-labelledby="reader-picks-heading" className="mt-10 border-t border-border pt-6">
          <h2 id="reader-picks-heading" className="font-display text-2xl uppercase">Fresh picks from readers</h2>
          <p className="mt-1 text-sm text-muted-foreground">Someone thinks a game deserves a spot. Give their suggestion a look.</p>
          <SuggestionQueue canReview={access.canPublish} />
        </section>
        </>}
        <details className="mt-8 rounded-sm border border-border bg-card/30 p-5">
          <summary className="flex cursor-pointer items-center gap-3 text-sm font-bold"><Settings2 aria-hidden="true" className="size-4 text-dash" />Site health & team tools</summary>
          <p className="mt-3 text-sm text-muted-foreground">Image checks{access.canManageTeam ? ", privacy requests, team access and recent activity" : " for the whole site"}. Kept out of your way while you write.</p>
          <ImageHealth />
          {access.canManageTeam && <><PrivacyRequests /><TeamAccess userId={userId} /><TeamActivity /></>}
        </details>
        <div className="mt-6 flex gap-5 text-sm">{communityOpen && <Link to="/diary">My game diary</Link>}<Link to="/moderation" className="font-bold text-link underline visited:text-link-visited">Reported ratings and comments</Link></div>
      </>}
    </div>
  );
}
