import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PartyPopper } from "lucide-react";
import { suggestionNoticesQuery, dismissSuggestionNotice } from "@/lib/achievements";
import { useViewer } from "@/lib/community";

/** Tells a signed-in reader, on any page, that an editor approved a game they suggested. Each notice stays until they close it. */
export function SuggestionNotices() {
  const viewer = useViewer();
  const userId = viewer.data?.id ?? "";
  const qc = useQueryClient();
  const notices = useQuery({ ...suggestionNoticesQuery(userId), enabled: !!userId });
  const dismiss = useMutation({
    mutationFn: dismissSuggestionNotice,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["community", "suggestion-notices"] }),
  });
  if (!userId || !notices.data?.length) return null;

  return (
    <section aria-label="Your approved suggestions" className="border-b border-primary/40 bg-primary/10">
      <ul className="mx-auto max-w-6xl divide-y divide-primary/20 px-4 sm:px-6">
        {notices.data.map((notice) => (
          <li key={notice.id} data-testid="suggestion-notice" className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
            <PartyPopper aria-hidden="true" size={20} className="shrink-0 text-primary" />
            <p role="status" className="min-w-0 break-words text-sm">
              <strong>Your suggestion made the list.</strong> An editor added <strong>{notice.game_title}</strong> to{" "}
              <Link to="/articles/$slug" params={{ slug: notice.list_slug }} className="text-link underline visited:text-link-visited">{notice.list_title}</Link>
              . It earned you a new achievement on{" "}
              <Link to="/me" className="text-link underline visited:text-link-visited">your page</Link>.
            </p>
            <button type="button" disabled={dismiss.isPending} onClick={() => dismiss.mutate(notice.id)} aria-label={`Close the notice about ${notice.game_title}`} className="col-span-2 min-h-11 justify-self-start rounded-sm border border-border px-4 text-sm font-bold disabled:opacity-50 sm:col-span-1 sm:justify-self-end">
              Got it
            </button>
          </li>
        ))}
      </ul>
      {dismiss.error && <p role="alert" className="mx-auto max-w-6xl px-4 pb-3 text-sm text-destructive sm:px-6">The notice could not be closed. Please try again.</p>}
    </section>
  );
}
