import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { ownMemberQuery, useViewer } from "@/lib/community";
import { addComment, commentsQuery, deleteComment, friendIds, friendshipsQuery, reportComment, type CommentTarget } from "@/lib/friends";
import { formatDate } from "@/lib/articles";

// Same look as the site's other text fields; kept here because Community.tsx renders this component.
const inputClass = "mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-sm";
const small = "inline-flex min-h-11 items-center text-xs text-muted-foreground underline";

/** Comments under a shared list or rating. Signed-in members read them; the owner and their friends write them. */
export function Comments({ target, ownerId, startOpen = false }: { target: CommentTarget; ownerId: string; startOpen?: boolean }) {
  const viewer = useViewer();
  const me = viewer.data?.id ?? "";
  const qc = useQueryClient();
  const [open, setOpen] = useState(startOpen);
  const [text, setText] = useState("");
  const [reported, setReported] = useState<string[]>([]);
  const comments = useQuery({ ...commentsQuery(target), enabled: !!me });
  const own = useQuery({ ...ownMemberQuery(me), enabled: !!me && open });
  const friends = useQuery({ ...friendshipsQuery(me), enabled: !!me && open });
  const refresh = () => qc.invalidateQueries({ queryKey: ["community", "comments"] });
  const post = useMutation({ mutationFn: () => addComment(me, target, text), onSuccess: () => { setText(""); refresh(); } });
  const remove = useMutation({ mutationFn: deleteComment, onSuccess: refresh });
  const report = useMutation({
    mutationFn: async (id: string) => {
      const reason = prompt("What is wrong with this comment?");
      if (!reason?.trim()) return null;
      await reportComment(me, id, reason);
      return id;
    },
    onSuccess: (id) => { if (id) setReported((r) => [...r, id]); },
  });
  if (!me) return null;
  const rows = comments.data ?? [];
  const mayWrite = !!own.data?.username && (me === ownerId || friendIds(friends.data ?? [], me).includes(ownerId));
  return (
    <section data-testid="comments" className="mt-3 rounded-sm border border-border bg-card/60 px-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex min-h-11 w-full items-center gap-2 text-left text-sm font-bold">
        <MessageCircle aria-hidden="true" className="size-4 text-primary" />
        {rows.length === 0 ? "Comments" : `${rows.length} ${rows.length === 1 ? "comment" : "comments"}`}
      </button>
      {open && (
        <div className="border-t border-border pb-4 pt-3">
          {comments.error ? <p role="alert" className="text-sm">{comments.error.message}</p>
            : rows.length === 0 ? <p className="text-sm text-muted-foreground">No comments yet.</p>
            : (
              <ul className="space-y-3">
                {rows.map((c) => (
                  <li key={c.id} className="text-sm">
                    <p className="text-xs text-muted-foreground">
                      {c.community_members?.username
                        ? <Link to="/members/$username" params={{ username: c.community_members.username }} className="font-bold text-link visited:text-link-visited">@{c.community_members.username}</Link>
                        : "gamer"}
                      {" · "}{formatDate(c.created_at)}{c.hidden ? " · Hidden by moderation" : ""}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">{c.body}</p>
                    <div className="flex gap-4">
                      {(c.user_id === me || ownerId === me) && <button type="button" disabled={remove.isPending} onClick={() => { if (confirm("Delete this comment?")) remove.mutate(c.id); }} className={small}>Delete</button>}
                      {c.user_id !== me && (reported.includes(c.id)
                        ? <span role="status" className="inline-flex min-h-11 items-center text-xs text-muted-foreground">Reported. Thank you.</span>
                        : <button type="button" disabled={report.isPending} onClick={() => report.mutate(c.id)} className={small}>Report</button>)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          {(remove.error ?? report.error) && <p role="alert" className="mt-2 text-sm text-destructive">{(remove.error ?? report.error)?.message}</p>}
          {own.isPending || friends.isPending ? null : mayWrite ? (
            <form className="mt-4" onSubmit={(e) => { e.preventDefault(); if (text.trim()) post.mutate(); }}>
              <label className="block text-sm">Add a comment
                <textarea rows={2} maxLength={1000} required value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />
              </label>
              <button disabled={post.isPending || !text.trim()} className="mt-2 inline-flex min-h-11 items-center rounded-sm bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">{post.isPending ? "Posting…" : "Post comment"}</button>
              {post.error && <p role="alert" className="mt-2 text-sm text-destructive">{post.error.message}</p>}
            </form>
          ) : <p className="mt-4 text-xs text-muted-foreground">{own.data?.username ? "Only friends can comment here." : "Choose a username on your profile to comment."}</p>}
        </div>
      )}
    </section>
  );
}
