import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link, useNavigate } from "@tanstack/react-router";
import { membersQuery } from "@/lib/members";
import { deleteMember } from "@/lib/members.functions";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";

const button = "inline-flex min-h-11 items-center justify-center rounded-sm border border-border px-4 py-2 text-sm font-bold disabled:opacity-50";
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

export function MemberMonitor({ userId, search, page }: { userId: string; search: string; page: number }) {
  const report = useQuery(membersQuery(userId, search, page));
  const navigate = useNavigate();
  const [text, setText] = useState(search);
  const [target, setTarget] = useState<{ id: string; email: string } | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [deleted, setDeleted] = useState(false);
  const qc = useQueryClient();
  const removeMember = useServerFn(deleteMember);
  const removal = useMutation({ mutationFn: removeMember, onSuccess: async () => {
    setTarget(null); setConfirmation(""); setDeleted(true);
    await Promise.all([qc.invalidateQueries({ queryKey: ["team", "members"] }), qc.invalidateQueries({ queryKey: ["community"] })]);
  } });
  useEffect(() => { setText(search); }, [search]);
  const pages = Math.max(1, Math.ceil((report.data?.matched ?? 0) / 20));
  return <section aria-labelledby="members-heading" className="mt-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="members-heading" className="font-display text-3xl uppercase">Members</h2>
      <button className={button} disabled={report.isFetching} onClick={() => { report.refetch(); }}>Refresh members</button>
    </div>
    <p className="mt-2 text-sm text-muted-foreground">Registered accounts, newest first. Private to team managers. Last sign-in is not a record of every visit.</p>
    {deleted && <p role="status" className="mt-4 text-sm text-primary">Member account deleted.</p>}
    <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); navigate({ to: "/dashboard", search: { tab: "members", q: text.trim().slice(0, 200) || undefined } }); }}>
      <label className="min-w-0 grow"><span className="sr-only">Find a member</span><input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search email or username" className="h-11 w-full rounded-sm border border-input bg-background px-3 text-sm" /></label>
      <button className={button}>Search members</button>
    </form>
    {report.isPending ? <p role="status" className="mt-6">Loading members…</p> : report.error ? <p role="alert" className="mt-6 text-destructive">{report.error.message} Try Refresh members.</p> : report.data && <>
      <div aria-label="Signup totals" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Registered accounts", report.data.total], ["Readers", report.data.readers], ["Editorial team", report.data.team], ["Joined in the last 7 days", report.data.recent]].map(([label, value]) => <div key={label} className="rounded-sm border border-border bg-card/40 p-4"><p className="font-display text-3xl text-dash">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div>)}
      </div>
      <p role="status" className="mt-5 text-xs text-muted-foreground">{report.data.matched} {search ? "matching accounts" : "accounts"} · Page {page} of {pages}</p>
      {report.data.rows.length ? <ul className="mt-3 divide-y divide-border rounded-sm border border-border bg-card/30">
        {report.data.rows.map((member) => <li key={member.id} className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold text-dash">{member.isTeam ? "Editorial team" : "Reader"}</span><span className="text-xs text-muted-foreground">{member.confirmed ? "Email confirmed" : "Awaiting email confirmation"}</span></div>
          <p className="mt-2 break-all font-bold">{member.email ?? "No email address"}</p>
          <p className="mt-1 text-sm">{member.username ? <Link to="/members/$username" params={{ username: member.username }} className="underline">@{member.username}</Link> : <span className="text-muted-foreground">No username yet</span>}</p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Joined {date.format(new Date(member.joined))}<br />Last sign-in: {member.lastSignIn ? date.format(new Date(member.lastSignIn)) : "No sign-in recorded"}</p>
          <p className="mt-3 text-xs leading-relaxed">{member.favoriteGames} favorite games · {member.favoriteLists} favorite lists · {member.lists} personal lists · {member.achievements} achievements</p>
          {!member.isTeam && member.id !== userId && member.email && <button type="button" className={`${button} mt-4 text-destructive`} onClick={() => { removal.reset(); setDeleted(false); setConfirmation(""); setTarget({ id: member.id, email: member.email! }); }} aria-label={`Delete account for ${member.email}`}>Delete account</button>}
        </li>)}
      </ul> : <p className="mt-4 rounded-sm border border-dashed border-border p-6 text-muted-foreground">{search ? "No members match this search." : "No members on this page."}</p>}
      {pages > 1 && <nav aria-label="Member pages" className="mt-5 flex flex-wrap gap-3">{page > 1 && <Link to="/dashboard" search={{ tab: "members", q: search || undefined, page: page - 1 }} className={button}>Previous members</Link>}{page < pages && <Link to="/dashboard" search={{ tab: "members", q: search || undefined, page: page + 1 }} className={button}>Next members</Link>}</nav>}
      {search && <Link to="/dashboard" search={{ tab: "members" }} className={`${button} mt-4`}>Clear member search</Link>}
      {page > pages && <Link to="/dashboard" search={{ tab: "members", q: search || undefined, page: pages }} className={`${button} mt-4`}>Back to members</Link>}
    </>}
    <AlertDialog open={target !== null} onOpenChange={(open) => { if (!open && !removal.isPending) { setTarget(null); setConfirmation(""); } }}>
      <AlertDialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg">
        <AlertDialogTitle>Delete member account?</AlertDialogTitle>
        <AlertDialogDescription className="break-words">Permanently delete {target?.email} and their profile, personal lists, favorites, achievements, diary entries, and Steam connection. This cannot be undone. Existing ratings and game suggestions remain without an account link.</AlertDialogDescription>
        <form onSubmit={(event) => { event.preventDefault(); if (target && confirmation.trim().toLowerCase() === target.email.toLowerCase()) removal.mutate({ data: { memberId: target.id, confirmationEmail: confirmation } }); }}>
          <label className="block text-sm">Type the member's email to confirm<input type="email" autoComplete="off" value={confirmation} disabled={removal.isPending} onChange={(event) => setConfirmation(event.target.value)} className="mt-2 h-11 w-full rounded-sm border border-input bg-background px-3" /></label>
          {removal.error && <p role="alert" className="mt-3 text-sm text-destructive">{removal.error.message}</p>}
          <AlertDialogFooter className="mt-5 gap-2">
            <AlertDialogCancel disabled={removal.isPending}>Cancel</AlertDialogCancel>
            <button type="submit" disabled={removal.isPending || !target || confirmation.trim().toLowerCase() !== target.email.toLowerCase()} className={`${button} bg-destructive text-destructive-foreground`}>{removal.isPending ? "Deleting…" : "Permanently delete account"}</button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  </section>;
}