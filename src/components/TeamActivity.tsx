import { useQuery } from "@tanstack/react-query";
import { formatTeamActivity, teamActivityQuery } from "@/lib/writer";

const timestamp = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function TeamActivity() {
  const activity = useQuery(teamActivityQuery());

  return (
    <section aria-labelledby="activity-heading" className="mt-12">
      <div className="flex items-center justify-between gap-4">
        <h2 id="activity-heading" className="font-display text-2xl uppercase">Team activity</h2>
        <button type="button" onClick={() => activity.refetch()} disabled={activity.isFetching} className="shrink-0 text-sm text-link underline visited:text-link-visited disabled:opacity-50">
          {activity.isFetching ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">The latest 50 list and team-access changes. Activity before this log was added isn’t included.</p>

      {activity.error && <p role="alert" className="mt-4 rounded-sm border border-destructive p-4 text-sm text-destructive">{activity.error.message}</p>}
      {activity.isPending ? (
        <p className="mt-4 rounded-sm border border-border p-4 text-muted-foreground">Loading activity…</p>
      ) : activity.data?.length === 0 ? (
        <p className="mt-4 rounded-sm border border-border p-4 text-muted-foreground">No activity yet. Saving a list or changing team access will add the first entry.</p>
      ) : (
        <ol className="mt-4 divide-y divide-border rounded-sm border border-border">
          {(activity.data ?? []).map((entry) => (
            <li key={entry.id} data-testid="team-activity-entry" className="grid gap-1 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-4">
              <p className="min-w-0 text-sm">{formatTeamActivity(entry)}</p>
              <time dateTime={entry.created_at} className="shrink-0 text-xs text-muted-foreground">{timestamp.format(new Date(entry.created_at))}</time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
