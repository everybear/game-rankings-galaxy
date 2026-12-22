import { useQuery } from "@tanstack/react-query";
import { Crosshair } from "lucide-react";
import { achievementThread, achievementsQuery } from "@/lib/achievements";
import { Empty } from "@/components/Community";

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

/** A person's earned achievements as a thread of posts, newest first. `own` is the private profile; `publicProfile` says whether others can see it yet. */
export function AchievementThread({ userId, own = false, publicProfile = true }: { userId: string; own?: boolean; publicProfile?: boolean }) {
  const rows = useQuery(achievementsQuery(userId));
  const posts = achievementThread(rows.data ?? []);
  return (
    <section aria-labelledby="achievements" className="mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="achievements" className="font-display text-2xl uppercase">Achievements</h2>
        {posts.length > 0 && <p className="text-sm text-muted-foreground">{posts.length} earned{own ? (publicProfile ? " · shown on your public profile" : " · only you can see these until you choose a username") : ""}</p>}
      </div>
      {rows.isPending ? <p className="mt-4 text-sm text-muted-foreground">Loading achievements…</p>
        : rows.error ? <p role="alert" className="mt-4">Achievements could not be loaded. Please refresh.</p>
        : posts.length === 0 ? <div className="mt-5"><Empty title="No achievements yet">{own ? "Rumor has it someone in a red suit runs across the home page in late December. Take the shot." : "Nothing earned so far."}</Empty></div>
        : (
          <ol data-testid="achievement-thread" className="mt-5 max-w-2xl border-l border-border">
            {posts.map((post) => (
              <li key={post.id} className="relative pb-5 pl-8 last:pb-0">
                <span aria-hidden="true" className="absolute -left-4 top-3 flex size-8 items-center justify-center rounded-full border border-primary bg-background text-primary"><Crosshair size={16} strokeWidth={1.8} /></span>
                <article className="rounded-sm border border-border bg-card p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">
                    {post.kicker}{post.key === "santa_again" ? ` · repeat hit no. ${post.times}` : ""} · <time dateTime={post.at}>{day.format(new Date(post.at))}</time>
                  </p>
                  <h3 className="mt-1 font-display text-xl uppercase leading-tight">{post.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{post.message}</p>
                </article>
              </li>
            ))}
          </ol>
        )}
    </section>
  );
}
