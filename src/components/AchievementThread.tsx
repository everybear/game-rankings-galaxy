import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Crosshair, Gamepad2 } from "lucide-react";
import { achievementThread, achievementsQuery } from "@/lib/achievements";
import { steamAchievementsQuery } from "@/lib/steam-link";
import { Empty } from "@/components/Community";

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

/** A person's earned achievements as a thread of posts, newest first. `own` is the private profile; `publicProfile` says whether others can see it yet. */
export function AchievementThread({ userId, own = false, publicProfile = true }: { userId: string; own?: boolean; publicProfile?: boolean }) {
  const rows = useQuery(achievementsQuery(userId, own));
  // Steam unlocks arrive only for their owner, or when the owner chose to share them.
  const steam = useQuery({ ...steamAchievementsQuery(userId), enabled: !!userId });
  const own_posts = achievementThread(rows.data ?? []).map((post) => ({ id: post.id, at: post.at, kicker: post.kicker, title: post.title, message: post.message, steam: false }));
  const steamPosts = (steam.data ?? []).map((a) => ({ id: `steam-${a.app_id}-${a.api_name}`, at: a.unlocked_at, kicker: a.game_title ? `Steam · ${a.game_title}` : "Steam", title: a.title, message: a.description, steam: true }));
  const posts = [...own_posts, ...steamPosts].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <details open={own ? undefined : true} aria-labelledby="achievements" className="group mt-12 rounded-sm border border-border p-5 sm:p-6">
      <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
        <h2 id="achievements" className="min-w-0 font-display text-2xl uppercase">Achievements</h2>
        <ChevronDown aria-hidden="true" size={20} className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        {posts.length > 0 && <p className="col-span-2 min-w-0 text-sm text-muted-foreground">{own_posts.length} earned{steamPosts.length > 0 ? ` · ${steamPosts.length === 100 ? "latest 100" : steamPosts.length} from Steam` : ""}{own ? (publicProfile ? " · shown on your public profile" : " · only you can see these until you choose a username") : ""}</p>}
      </summary>
      {rows.isPending ? <p className="mt-4 text-sm text-muted-foreground">Loading achievements…</p>
        : rows.error ? <p role="alert" className="mt-4">Achievements could not be loaded. Please refresh.</p>
        : posts.length === 0 ? <div className="mt-5"><Empty title="No achievements yet">{own ? "Choose your gamer username, write a bio, heart a game or create your own list. Your first achievement is closer than your next finished backlog game." : "Nothing earned so far."}</Empty></div>
        : (
          <div tabIndex={0} role="group" aria-label="Earned achievements" className="mt-5 max-h-80 overflow-y-auto overscroll-contain py-1 pl-4 pr-2">
          <ol data-testid="achievement-thread" className="max-w-2xl border-l border-border">
            {posts.map((post) => (
              <li key={post.id} className="relative pb-5 pl-8 last:pb-0">
                <span aria-hidden="true" className="absolute -left-4 top-3 flex size-8 items-center justify-center rounded-full border border-primary bg-background text-primary">{post.steam ? <Gamepad2 size={16} strokeWidth={1.8} /> : <Crosshair size={16} strokeWidth={1.8} />}</span>
                <article className="rounded-sm border border-border bg-card p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">
                    {post.kicker} · <time dateTime={post.at}>{day.format(new Date(post.at))}</time>
                  </p>
                  <h3 className="mt-1 font-display text-xl uppercase leading-tight">{post.title}</h3>
                  {post.message && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{post.message}</p>}
                </article>
              </li>
            ))}
          </ol>
          </div>
        )}
    </details>
  );
}
