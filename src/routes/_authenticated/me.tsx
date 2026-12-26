import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ownMemberQuery } from "@/lib/community";
import { myAccessQuery } from "@/lib/writer";
import { ReaderProfile } from "@/components/ReaderProfile";

export const Route = createFileRoute("/_authenticated/me")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "My gameode — gameode" },
      { name: "description", content: "Your favorite games, favorite lists and the lists you made on gameode." },
      { property: "og:title", content: "My gameode — gameode" },
      { property: "og:description", content: "Your favorite games, favorite lists and the lists you made on gameode." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyGameode,
});

const textLink = "text-link underline visited:text-link-visited";

function MyGameode() {
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const me = useQuery(myAccessQuery(userId));
  const member = useQuery(ownMemberQuery(userId));
  async function signOut() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (member.isPending || me.isPending) return <p className="p-12 text-center text-muted-foreground">Opening your page…</p>;
  if (member.error || me.error) return <p role="alert" className="p-12 text-center">Your page could not be loaded. Please refresh.</p>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[.25em] text-primary">My gameode</p>
          <h1 className="mt-3 break-words font-display text-4xl uppercase sm:text-5xl">{member.data ? `@${member.data.username}` : "Welcome, gamer"}</h1>
          <p className="mt-3 text-sm text-muted-foreground">Your favorite games, favorite lists and the lists you make.</p>
          <div className="mt-3 flex flex-wrap gap-5 text-sm">
            <Link to="/friends" className={textLink + " inline-flex min-h-11 items-center font-bold"}>Friends</Link>
            {me.data.isWriter && <Link to="/dashboard" className={textLink + " inline-flex min-h-11 items-center"}>Writer dashboard</Link>}
          </div>
        </div>
        <button onClick={signOut} className="min-h-11 shrink-0 text-xs text-muted-foreground underline">Sign out</button>
      </header>
      <ReaderProfile userId={userId} displayName={me.data.displayName} />
    </div>
  );
}
