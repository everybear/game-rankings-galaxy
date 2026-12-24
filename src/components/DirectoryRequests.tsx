import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const day = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" });
const button = "inline-flex min-h-11 items-center justify-center rounded-sm border border-border px-4 py-2 text-sm font-bold disabled:opacity-50";
const key = ["team", "directory-requests"] as const;

/** Games readers asked for that the directory lacks. `onUse` starts the add-a-game form with the name. */
export function DirectoryRequests({ onUse }: { onUse: (title: string) => void }) {
  const qc = useQueryClient();
  const requests = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("directory_requests").select("id, title, requested_by, created_at").eq("status", "pending").order("created_at").order("id").limit(100);
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
  const dismiss = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("dismiss_directory_request", { _id: id });
      if (error) throw new Error(error.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
  if (!requests.data?.length && !requests.error) return null;

  return (
    <section aria-labelledby="directory-requests-heading" className="mt-8 rounded-sm border border-border bg-card/30 p-5 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-widest text-dash">Directory / asked for by readers</p>
      <h2 id="directory-requests-heading" className="mt-2 font-display text-3xl uppercase">
        Games readers asked for
        {!!requests.data?.length && <span className="ml-3 rounded-sm bg-secondary px-2 py-1 align-middle font-sans text-xs font-bold text-secondary-foreground">{requests.data.length} waiting</span>}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Readers could not find these in the game directory. Adding a game under exactly this name clears its request; dismiss the ones that are not games or are already listed under another name.</p>
      {requests.error && <p role="alert" className="mt-4 text-sm text-destructive">{requests.error.message}</p>}
      {dismiss.error && <p role="alert" className="mt-4 text-sm text-destructive">{dismiss.error.message}</p>}
      <ul className="mt-5 divide-y divide-border rounded-sm border border-border">
        {(requests.data ?? []).map((request) => (
          <li key={request.id} data-testid="directory-request" className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <p className="min-w-0 break-words text-sm">
              <strong>{request.title}</strong>
              <span className="block text-xs text-muted-foreground">Asked by {request.requested_by || "a reader"} · {day.format(new Date(request.created_at))}</span>
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => onUse(request.title)} className={`${button} border-dash text-dash`}>Add this game</button>
              <button type="button" disabled={dismiss.isPending} onClick={() => dismiss.mutate(request.id)} className={button} aria-label={`Dismiss ${request.title}`}>Dismiss</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
