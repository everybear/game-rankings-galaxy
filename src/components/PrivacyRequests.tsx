import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { privacyRequestsQuery, type TeamPrivacyRequest } from "@/lib/writer";
import { privacyKindLabel, privacyKinds } from "@/lib/privacy-rules";

const day = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const kindLabel = (kind: string) => privacyKindLabel[privacyKinds.find((k) => k === kind) ?? "question"];
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const quiet = "rounded-sm border border-border px-4 py-2 text-sm disabled:opacity-50";

function RequestCard({ request }: { request: TeamPrivacyRequest }) {
  const qc = useQueryClient();
  const act = useMutation({
    mutationFn: async (action: "resolve" | "reopen" | "erase" | "delete") => {
      const { error } = await supabase.rpc("handle_privacy_request", { _id: request.id, _action: action });
      if (error) throw new Error(error.message);
    },
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ["team", "privacy"] }),
        qc.invalidateQueries({ queryKey: ["team", "activity"] }),
        qc.invalidateQueries({ queryKey: ["team", "suggestions"] }),
        qc.invalidateQueries({ queryKey: ["articles"] }),
      ]),
  });
  const open = request.status === "open";
  const found = request.rating_count + request.suggestion_count;

  return (
    <li data-testid="privacy-request" className="p-4">
      <div className="grid gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-4">
        <p className="min-w-0 text-sm font-bold">
          {kindLabel(request.kind)}
          {!open && <span className="ml-2 font-normal text-primary">Handled{request.resolver_name ? ` by ${request.resolver_name}` : ""}</span>}
        </p>
        <time dateTime={request.created_at} className="shrink-0 text-xs text-muted-foreground">{day.format(new Date(request.created_at))}</time>
      </div>
      <p className="mt-3 whitespace-pre-line break-words text-sm">{request.message}</p>
      <p className="mt-3 break-words text-xs text-muted-foreground">
        {request.reply_to ? <>Reply to: <span className="text-foreground">{request.reply_to}</span></> : "No reply address given, so no answer is expected."}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        {request.erased_at
          ? `Their ratings and suggestions were deleted on ${day.format(new Date(request.erased_at))}.`
          : request.has_device
            ? `Browser number attached: ${plural(request.rating_count, "rating")} and ${plural(request.suggestion_count, "suggestion")} found.`
            : "No browser number attached, so their ratings can't be found automatically."}
      </p>
      {act.error && <p role="alert" className="mt-3 text-sm text-destructive">{act.error.message}</p>}
      <div className="mt-3 flex flex-wrap gap-3">
        {open && request.has_device && found > 0 && (
          <button
            type="button"
            disabled={act.isPending}
            onClick={() => {
              if (window.confirm(`Delete ${plural(request.rating_count, "rating")} and ${plural(request.suggestion_count, "suggestion")} from this reader? This can't be undone.`)) act.mutate("erase");
            }}
            className="rounded-sm border border-destructive px-4 py-2 text-sm font-bold text-destructive disabled:opacity-50"
          >
            Delete their ratings and suggestions
          </button>
        )}
        {open ? (
          <button type="button" disabled={act.isPending} onClick={() => act.mutate("resolve")} className="rounded-sm bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">Mark as handled</button>
        ) : (
          <button type="button" disabled={act.isPending} onClick={() => act.mutate("reopen")} className={quiet}>Reopen</button>
        )}
        <button
          type="button"
          disabled={act.isPending}
          onClick={() => {
            if (window.confirm("Remove this request and its message from the dashboard? This can't be undone.")) act.mutate("delete");
          }}
          className={quiet}
        >
          Remove request
        </button>
      </div>
    </li>
  );
}

export function PrivacyRequests() {
  const requests = useQuery(privacyRequestsQuery());
  const open = (requests.data ?? []).filter((r) => r.status === "open");
  const handled = (requests.data ?? []).filter((r) => r.status !== "open");

  return (
    <section aria-labelledby="privacy-requests-heading" className="mt-12">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h2 id="privacy-requests-heading" className="font-display text-2xl uppercase">
          Privacy requests
          {open.length > 0 && <span data-testid="privacy-request-count" className="ml-3 rounded-sm bg-secondary px-2 py-1 align-middle font-sans text-xs font-bold text-secondary-foreground">{open.length} waiting</span>}
        </h2>
        <button type="button" onClick={() => requests.refetch()} disabled={requests.isFetching} className="shrink-0 text-sm text-link underline disabled:opacity-50">
          {requests.isFetching ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Sent by readers from the Privacy page. Only teammates who manage the team see them. The law gives you one month to answer. Games already approved onto a list stay there; remove the game or the reader's username in the list editor if they ask.
      </p>
      {requests.error && <p role="alert" className="mt-4 rounded-sm border border-destructive p-4 text-sm text-destructive">{requests.error.message}</p>}
      {requests.isPending ? (
        <p className="mt-4 rounded-sm border border-border p-4 text-muted-foreground">Loading requests…</p>
      ) : open.length === 0 ? (
        <p className="mt-4 rounded-sm border border-border p-4 text-muted-foreground">Nothing waiting. New privacy requests will show up here.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-sm border border-border">
          {open.map((r) => <RequestCard key={r.id} request={r} />)}
        </ul>
      )}
      {handled.length > 0 && (
        <details className="mt-4 rounded-sm border border-border text-sm">
          <summary className="p-4 font-semibold">Handled ({handled.length}), removed automatically after a year</summary>
          <ul className="divide-y divide-border border-t border-border">
            {handled.map((r) => <RequestCard key={r.id} request={r} />)}
          </ul>
        </details>
      )}
    </section>
  );
}
