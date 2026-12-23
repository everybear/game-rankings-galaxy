import type { CSSProperties } from "react";
import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { myAccessQuery } from "@/lib/writer";
import { inkColor, inkColors, type InkColor } from "@/lib/rich-text";
import { TeamAccess } from "@/components/TeamAccess";
import { TeamInviteLink } from "@/components/TeamInviteLink";

export const Route = createFileRoute("/_authenticated/profile")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Profile settings — gameode" },
      { name: "description", content: "Personalize your gameode writer workspace color." },
      { property: "og:title", content: "Profile settings — gameode" },
      { property: "og:description", content: "Personalize your gameode writer workspace color." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfileSettings,
});

function ProfileSettings() {
  const { userId } = Route.useRouteContext();
  const hydrated = useHydrated();
  const qc = useQueryClient();
  const me = useQuery(myAccessQuery(userId));
  const isWriter = me.data?.isWriter ?? false;
  const accent = inkColor(me.data?.dashboardAccent);
  const color = useMutation({
    mutationFn: async (value: InkColor) => {
      const { data, error } = await supabase.from("profile_settings").upsert({ user_id: userId, dashboard_accent: value, updated_at: new Date().toISOString() }).select("dashboard_accent").single();
      if (error || !data) throw new Error("Your color could not be saved. Please try again.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me", userId] }),
  });

  if (me.isPending) return <p className="p-12 text-center text-muted-foreground">Loading your profile settings…</p>;
  if (me.error) return <p role="alert" className="p-12 text-center">Your profile settings could not be loaded. Please refresh.</p>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10" style={{ "--dash-accent": accent.token } as CSSProperties}>
      <Link to="/dashboard" className="inline-flex min-h-11 items-center text-sm text-link underline visited:text-link-visited">Dashboard</Link>
      <header className="mt-2 rounded-sm border border-border border-t-2 border-t-dash bg-card/60 p-5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-dash">gameode / profile settings</p>
        <h1 className="mt-3 break-words font-display text-3xl uppercase sm:text-4xl">{me.data?.displayName || "Your profile"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Choose how your writer workspace looks when you sign in.</p>
      </header>
      {!isWriter ? (
        <p className="mt-6 rounded-sm border border-border p-6 text-muted-foreground">These settings are for the writing team, which is by invitation only. <Link to="/me" className="text-link underline visited:text-link-visited">Go to my favorites and lists</Link></p>
      ) : (
        <section aria-labelledby="make-it-yours-heading" className="mt-6 rounded-sm border border-border bg-card/30 p-5 sm:p-6">
          <h2 id="make-it-yours-heading" className="font-display text-2xl uppercase">Make it yours</h2>
          <p className="mt-1 text-sm text-muted-foreground">Pick an accent color for your dashboard and list editor.</p>
          <div role="group" aria-label="Dashboard accent color" className="mt-4 flex flex-wrap gap-2">
            {inkColors.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-label={`${c.label} dashboard`}
                title={`${c.label} dashboard`}
                aria-pressed={accent.value === c.value}
                disabled={!hydrated || color.isPending}
                onClick={() => color.mutate(c.value)}
                className="flex size-11 items-center justify-center rounded-sm border border-border aria-pressed:border-dash aria-pressed:bg-muted disabled:opacity-50"
              >
                <span aria-hidden="true" className="size-5 rounded-full" style={{ backgroundColor: c.token }} />
              </button>
            ))}
          </div>
          {color.isSuccess && <p role="status" className="mt-3 text-xs text-muted-foreground">Your color is saved.</p>}
          {color.error && <p role="alert" className="mt-3 text-xs text-destructive">{color.error.message}</p>}
        </section>
      )}
      {me.data?.canManageTeam && (
        <>
          <TeamInviteLink canPublish={me.data.canPublish} />
          <TeamAccess userId={userId} />
          <p className="mt-3 text-xs text-muted-foreground">Writing for gameode is by invitation only. An invited person gets writing access when they register with the email you add here; anyone else who registers gets a reader account.</p>
        </>
      )}
    </div>
  );
}