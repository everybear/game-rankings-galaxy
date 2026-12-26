import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, ListChecks, Star, Trophy } from "lucide-react";
import { ownMemberQuery } from "@/lib/community";
import { acceptFriend, findMembersQuery, friendStreamQuery, friendshipsQuery, removeFriend, type StreamItem } from "@/lib/friends";
import { achievements } from "@/lib/achievements";
import { formatDate } from "@/lib/articles";
import { Empty, PageHeading, buttonClass, inputClass } from "@/components/Community";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { Comments } from "@/components/Comments";

export const Route = createFileRoute("/_authenticated/friends")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Friends — gameode" },
      { name: "description", content: "Your gameode friends and the latest game lists, ratings and favorites they share." },
      { property: "og:title", content: "Friends — gameode" },
      { property: "og:description", content: "Your gameode friends and the latest game lists, ratings and favorites they share." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Friends,
});

const h2 = "font-display text-2xl uppercase";
const quiet = "inline-flex min-h-11 items-center px-2 text-sm text-muted-foreground underline";
const profileLink = "font-bold text-link visited:text-link-visited";

function Friends() {
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const own = useQuery(ownMemberQuery(userId));
  const rows = useQuery(friendshipsQuery(userId));
  const stream = useQuery(friendStreamQuery(userId));
  const change = useMutation({
    mutationFn: (input: { other: string; accept: boolean }) => (input.accept ? acceptFriend(userId, input.other) : removeFriend(userId, input.other)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["community"] }),
  });
  const all = rows.data ?? [];
  const received = all.filter((r) => r.status === "pending" && r.addressee_id === userId);
  const sent = all.filter((r) => r.status === "pending" && r.requester_id === userId);
  const friends = all.filter((r) => r.status === "accepted");

  if (own.isPending) return <p className="p-12 text-center text-muted-foreground">Opening your friends…</p>;
  if (!own.data?.username) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Empty title="Choose a username first">Friends find you by your gamer username.<br /><Link to="/me" className={buttonClass + " mt-4"}>Set up my profile</Link></Empty>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <PageHeading eyebrow="Good games. Better company." title="Friends" description="The game lists, ratings and favorites your friends share, newest first." />
      {change.error && <p role="alert" className="mb-4 text-sm text-destructive">{change.error.message}</p>}
      {received.length > 0 && (
        <section data-testid="friend-requests" className="neon-frame mb-8 rounded-sm border border-primary/40 bg-card p-5">
          <h2 className={h2}>Friend requests</h2>
          <ul className="mt-3 divide-y divide-border">
            {received.map((r) => (
              <li key={r.otherId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                <Link to="/members/$username" params={{ username: r.username }} className={profileLink + " truncate"}>@{r.username}</Link>
                <span className="flex items-center gap-2">
                  <button disabled={change.isPending} onClick={() => change.mutate({ other: r.otherId, accept: true })} className="inline-flex min-h-11 items-center rounded-sm bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">Accept</button>
                  <button disabled={change.isPending} onClick={() => change.mutate({ other: r.otherId, accept: false })} className={quiet}>Decline</button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-labelledby="stream" className="min-w-0">
          <h2 id="stream" className={h2}>Latest from friends</h2>
          <div className="mt-5 space-y-4">
            {stream.isPending ? <p className="text-sm text-muted-foreground">Loading…</p>
              : stream.error ? <p role="alert">{stream.error.message}</p>
              : stream.data.length === 0 ? <Empty title={friends.length ? "Nothing shared yet" : "Add your first friend"}>{friends.length ? "When your friends share a list, a rating or a favorite, it shows up here." : "Find a gamer by username, send a request, and their shared lists and ratings appear here once they accept."}</Empty>
              : stream.data.map((item) => <StreamCard key={`${item.kind}-${item.ref_id}-${item.user_id}`} item={item} />)}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Only what your friends chose to share appears here. Private lists and ratings stay private.</p>
        </section>
        <aside className="min-w-0 space-y-10">
          <FindGamers />
          <section aria-labelledby="my-friends">
            <h2 id="my-friends" className={h2}>My friends{friends.length ? ` (${friends.length})` : ""}</h2>
            {rows.isPending ? <p className="mt-3 text-sm text-muted-foreground">Loading…</p> : rows.error ? <p role="alert" className="mt-3 text-sm">{rows.error.message}</p> : friends.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No friends yet.</p> : (
              <ul className="mt-3 space-y-2">
                {friends.map((r) => (
                  <li key={r.otherId}>
                    <Link to="/members/$username" params={{ username: r.username }} className="flex min-h-11 items-center gap-3 rounded-sm border border-border bg-card px-3 py-2">
                      <ProfileAvatar username={r.username} className="size-8 text-sm" />
                      <span className="truncate text-sm font-bold">@{r.username}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {sent.length > 0 && (
            <section aria-labelledby="sent">
              <h2 id="sent" className="text-sm font-bold">Requests you sent</h2>
              <ul className="mt-2 divide-y divide-border">
                {sent.map((r) => (
                  <li key={r.otherId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <Link to="/members/$username" params={{ username: r.username }} className={profileLink + " truncate text-sm"}>@{r.username}</Link>
                    <button disabled={change.isPending} onClick={() => change.mutate({ other: r.otherId, accept: false })} className={quiet}>Cancel</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function FindGamers() {
  const [text, setText] = useState("");
  const found = useQuery({ ...findMembersQuery(text), enabled: text.trim().length >= 2 });
  return (
    <section aria-labelledby="find">
      <h2 id="find" className={h2}>Find gamers</h2>
      <label className="mt-1 block text-sm text-muted-foreground">Search by username
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} maxLength={24} placeholder="e.g. pixelwanderer" className={inputClass} />
      </label>
      {text.trim().length >= 2 && (
        found.isPending ? <p className="mt-3 text-sm text-muted-foreground">Searching…</p>
          : found.error ? <p role="alert" className="mt-3 text-sm">{found.error.message}</p>
          : found.data.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No gamer with that username.</p>
          : (
            <ul className="mt-3 space-y-2">
              {found.data.map((m) => (
                <li key={m.user_id}>
                  <Link to="/members/$username" params={{ username: m.username }} className="flex min-h-11 items-center gap-3 rounded-sm border border-border bg-card px-3 py-2">
                    <ProfileAvatar username={m.username} className="size-8 text-sm" />
                    <span className="truncate text-sm font-bold">@{m.username}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )
      )}
    </section>
  );
}

function StreamCard({ item }: { item: StreamItem }) {
  const who = <Link to="/members/$username" params={{ username: item.username }} className={profileLink}>@{item.username}</Link>;
  const game = item.slug ? <Link to="/games/$slug" params={{ slug: item.slug }} className="font-display text-xl uppercase leading-tight">{item.title}</Link> : <span className="font-display text-xl uppercase leading-tight">{item.title}</span>;
  const award = (achievements as Record<string, { title: string } | undefined>)[item.title];
  const count = item.game_ids?.length ?? 0;
  const Icon = item.kind === "list" ? ListChecks : item.kind === "rating" ? Star : item.kind === "favorite" ? Heart : Trophy;
  return (
    <article data-testid="stream-item" className="rounded-sm border border-border bg-card p-5">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
        <span className="min-w-0">
          {who}{" "}
          {item.kind === "list" ? "shared a game list" : item.kind === "rating" ? "rated a game" : item.kind === "favorite" ? "added a favorite game" : "earned an achievement"}
          {" · "}{formatDate(item.at)}
        </span>
      </p>
      <div className="mt-3">
        {item.kind === "list" ? (
          <>
            <Link to="/members/$username" params={{ username: item.username }} className="break-words font-display text-xl uppercase leading-tight">{item.title}</Link>
            <p className="mt-1 text-xs text-muted-foreground">{count} {count === 1 ? "game" : "games"}</p>
          </>
        ) : item.kind === "achievement" ? <p className="font-bold">{award?.title ?? "A new achievement"}</p> : game}
        {item.kind === "rating" && item.rating ? <p aria-label={`${item.rating} out of 5 stars`} className="mt-1 tracking-widest text-primary">{"★".repeat(item.rating)}<span className="text-muted-foreground">{"☆".repeat(5 - item.rating)}</span></p> : null}
        {item.body && item.kind !== "achievement" && <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{item.body}</p>}
      </div>
      {item.kind === "list" && <Comments target={{ listId: item.ref_id }} ownerId={item.user_id} />}
      {item.kind === "rating" && <Comments target={{ logId: item.ref_id }} ownerId={item.user_id} />}
    </article>
  );
}
