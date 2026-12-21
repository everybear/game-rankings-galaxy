import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { contactMessagesQuery } from "@/lib/contact";

const button = "min-h-11 rounded-sm border border-border px-4 py-2 text-sm font-bold disabled:opacity-50";
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

export function ContactMessages({ page }: { page: number }) {
  const qc = useQueryClient();
  const messages = useQuery(contactMessagesQuery(page));
  const act = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "new" | "handled" | "delete" }) => {
      const query = action === "delete" ? supabase.from("contact_messages").delete() : supabase.from("contact_messages").update({ status: action });
      const { data, error } = await query.eq("id", id).select("id");
      if (error || !data?.length) throw new Error("The message couldn't be updated. Refresh and try again.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team", "contact"] }),
  });
  return <section aria-labelledby="contact-inbox-heading" className="mt-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="contact-inbox-heading" className="font-display text-3xl uppercase">Contact messages</h2><button className={button} disabled={messages.isFetching} onClick={() => { qc.invalidateQueries({ queryKey: ["team", "contact"] }); }}>Refresh messages</button></div>
    <p className="mt-2 text-sm text-muted-foreground">Private messages from the Contact page, newest first. Only team managers can see them. No emails are sent. Reply details are shown for you to use outside the dashboard.</p>
    {(act.error || messages.error) && <p role="alert" className="mt-4 text-sm text-destructive">{act.error?.message ?? messages.error?.message}</p>}
    {messages.isPending ? <p role="status" className="mt-6">Loading messages…</p> : !messages.error && <>
      <p className="mt-5 text-xs text-muted-foreground">{messages.data?.total ?? 0} messages</p>
      {messages.data?.rows.length ? <ul className="mt-3 space-y-4">{messages.data.rows.map((m) => <li data-testid="contact-message" key={m.id} className="rounded-sm border border-border bg-card/50 p-5">
        <div className="flex flex-wrap items-center gap-3"><span className={`rounded-sm border px-2 py-1 text-xs font-bold ${m.status === "new" ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>{m.status === "new" ? "New" : "Handled"}</span><time className="text-xs text-muted-foreground" dateTime={m.created_at}>{date.format(new Date(m.created_at))}</time></div>
        <h3 className="mt-3 break-words text-lg font-bold">{m.subject}</h3>
        <p className="mt-1 break-words text-xs text-muted-foreground">From {m.username || "a reader"} · {m.reply_email ? `Reply email: ${m.reply_email}` : "No reply email provided"}</p>
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed">{m.message}</p>
        <div className="mt-5 flex flex-wrap gap-3"><button className={button} disabled={act.isPending} onClick={() => act.mutate({ id: m.id, action: m.status === "new" ? "handled" : "new" })}>{m.status === "new" ? "Mark as handled" : "Reopen message"}</button><button className={`${button} text-destructive`} disabled={act.isPending} onClick={() => { if (window.confirm("Delete this contact message permanently?")) act.mutate({ id: m.id, action: "delete" }); }}>Delete message</button></div>
      </li>)}</ul> : <p className="mt-4 rounded-sm border border-dashed border-border p-6 text-muted-foreground">No messages on this page. New messages from the Contact form will appear here.</p>}
      {(messages.data?.pages ?? 1) > 1 && <nav aria-label="Contact message pages" className="mt-5 flex flex-wrap items-center gap-4">{page > 1 && <Link to="/dashboard" search={{ tab: "messages", page: page - 1 }} className={button}>Previous messages</Link>}<span className="text-sm">Page {page} of {messages.data?.pages}</span>{page < (messages.data?.pages ?? 1) && <Link to="/dashboard" search={{ tab: "messages", page: page + 1 }} className={button}>Next messages</Link>}</nav>}
      {page > (messages.data?.pages ?? 1) && <Link to="/dashboard" search={{ tab: "messages", page: messages.data?.pages ?? 1 }} className={`${button} mt-4 inline-block`}>Back to messages</Link>}
    </>}
  </section>;
}