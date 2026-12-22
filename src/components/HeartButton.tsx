import { Link, useHydrated } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { myFavoritesQuery, useViewer } from "@/lib/community";

const shape = "inline-flex min-h-11 items-center gap-2 rounded-sm border border-border px-4 text-sm font-bold text-foreground visited:text-foreground hover:border-secondary disabled:opacity-50";

/** Heart for a game or a best-of list. Signed-out visitors are sent to sign in; nothing is saved without an account. */
export function HeartButton({ kind, id, className = "" }: { kind: "game" | "list"; id: string; className?: string }) {
  const hydrated = useHydrated();
  const viewer = useViewer();
  const userId = viewer.data?.id ?? "";
  const qc = useQueryClient();
  const mine = useQuery({ ...myFavoritesQuery(userId), enabled: !!userId });
  const on = ((kind === "game" ? mine.data?.games : mine.data?.lists) ?? []).includes(id);
  const toggle = useMutation({
    mutationFn: async () => {
      const result = kind === "game"
        ? on ? await supabase.from("favorite_games").delete().eq("user_id", userId).eq("game_id", id) : await supabase.from("favorite_games").insert({ user_id: userId, game_id: id })
        : on ? await supabase.from("favorite_lists").delete().eq("user_id", userId).eq("article_id", id) : await supabase.from("favorite_lists").insert({ user_id: userId, article_id: id });
      if (result.error) throw new Error("Your favorite could not be saved. Please try again.");
    },
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ["community", "my-favorites"] }), qc.invalidateQueries({ queryKey: ["community", "favorites"] }), qc.invalidateQueries({ queryKey: ["community", "achievements"] })]),
  });

  if (hydrated && !viewer.isPending && !userId) {
    return <Link to="/auth" className={`${shape} ${className}`}><Heart aria-hidden="true" className="size-4" />Join in to favorite</Link>;
  }
  return (
    <span className={className}>
      <button type="button" aria-pressed={on} disabled={!hydrated || !userId || mine.isPending || toggle.isPending} onClick={() => toggle.mutate()} className={`${shape} aria-pressed:border-secondary`}>
        <Heart aria-hidden="true" className={on ? "size-4 fill-secondary text-secondary" : "size-4"} />
        {on ? "In your favorites" : "Add to favorites"}
      </button>
      {toggle.error && <span role="alert" className="mt-2 block text-xs text-destructive">{toggle.error.message}</span>}
    </span>
  );
}
