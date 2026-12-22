import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useViewer } from "@/lib/community";
import { buttonClass } from "@/components/Community";

export const Route = createFileRoute("/join/$token")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Writer invitation — gameode" },
    { name: "description", content: "Accept a private invitation to the gameode writing team." },
    { property: "og:title", content: "Writer invitation — gameode" },
    { property: "og:description", content: "Accept a private invitation to the gameode writing team." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
    { name: "referrer", content: "no-referrer" },
  ] }),
  component: JoinTeam,
});

function JoinTeam() {
  const { token } = Route.useParams();
  const viewer = useViewer();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const join = useMutation({ mutationFn: async () => {
    const { error } = await supabase.rpc("accept_team_invite_link", { _token: token });
    if (error) throw new Error("This invite link is no longer valid, or could not be accepted. Ask the person who invited you for a new one.");
  }, onSuccess: async () => { await qc.invalidateQueries(); navigate({ to: "/dashboard", replace: true }); } });
  return (
    <div className="mx-auto max-w-lg px-6 py-16">
      <p className="text-xs font-bold uppercase tracking-[.25em] text-primary">A seat on the writing team</p>
      <h1 className="mt-3 font-display text-4xl uppercase">You're invited</h1>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Someone on the gameode team invited you to write and edit game lists. This invitation is private and expires after 7 days.</p>
      {viewer.isPending ? <p className="mt-6 text-sm">Checking sign-in…</p> : viewer.data ? (
        <><p className="mt-5 text-sm text-muted-foreground">Accept the invitation with the account you're signed into now.</p><button disabled={join.isPending} onClick={() => join.mutate()} className={buttonClass + " mt-6"}>{join.isPending ? "Joining…" : "Join the writing team"}</button></>
      ) : <Link to="/auth" search={{ invite: token }} className={buttonClass + " mt-6"}>Sign in or register to join</Link>}
      {join.error && <p role="alert" className="mt-4 text-sm text-destructive">{join.error.message}</p>}
    </div>
  );
}
