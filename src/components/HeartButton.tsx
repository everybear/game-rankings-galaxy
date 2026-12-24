import { useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { myFavoritesQuery, useViewer } from "@/lib/community";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const shape = "inline-flex min-h-11 items-center gap-2 rounded-sm border border-border px-4 text-sm font-bold text-foreground visited:text-foreground hover:border-secondary disabled:opacity-50";
const compactShape = "grid size-11 place-items-center rounded-full text-foreground visited:text-foreground disabled:opacity-50";
const compactDisc = "grid size-8 place-items-center rounded-full border border-border bg-background/85 text-foreground backdrop-blur-sm transition hover:border-secondary hover:text-secondary";

/** Heart for a game or a best-of list. Signed-out visitors get a pop-up inviting them to join; nothing is saved without an account. */
export function HeartButton({ kind, id, className = "", compact = false, title }: { kind: "game" | "list"; id: string; className?: string; compact?: boolean; title?: string }) {
  const hydrated = useHydrated();
  const viewer = useViewer();
  const userId = viewer.data?.id ?? "";
  const qc = useQueryClient();
  const mine = useQuery({ ...myFavoritesQuery(userId), enabled: !!userId });
  const on = ((kind === "game" ? mine.data?.games : mine.data?.lists) ?? []).includes(id);
  const name = title ?? (kind === "game" ? "this game" : "this list");
  const actionLabel = on ? `Remove ${name} from favorites` : `Add ${name} to favorites`;
  const toggle = useMutation({
    mutationFn: async () => {
      const result = kind === "game"
        ? on ? await supabase.from("favorite_games").delete().eq("user_id", userId).eq("game_id", id) : await supabase.from("favorite_games").insert({ user_id: userId, game_id: id })
        : on ? await supabase.from("favorite_lists").delete().eq("user_id", userId).eq("article_id", id) : await supabase.from("favorite_lists").insert({ user_id: userId, article_id: id });
      if (result.error) throw new Error("Your favorite could not be saved. Please try again.");
    },
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ["community", "my-favorites"] }), qc.invalidateQueries({ queryKey: ["community", "favorites"] }), qc.invalidateQueries({ queryKey: ["community", "recommended"] }), qc.invalidateQueries({ queryKey: ["community", "chart"] }), qc.invalidateQueries({ queryKey: ["community", "achievements"] })]),
  });

  const signedOut = hydrated && !viewer.isPending && !userId;
  const [joinOpen, setJoinOpen] = useState(false);
  return (
    <span className={`${compact ? "relative inline-block" : ""} ${className}`}>
      <button type="button" aria-pressed={on} aria-label={compact ? actionLabel : undefined} title={compact ? actionLabel : undefined} disabled={!signedOut && (!hydrated || !userId || mine.isPending || toggle.isPending)} onClick={() => (signedOut ? setJoinOpen(true) : toggle.mutate())} className={compact ? compactShape : `${shape} aria-pressed:border-secondary`}>
        {compact ? <span className={`${compactDisc} ${on ? "border-secondary text-secondary" : ""}`}><Heart aria-hidden="true" className={on ? "size-4 fill-secondary text-secondary" : "size-4"} /></span> : <>
          <Heart aria-hidden="true" className={on ? "size-4 fill-secondary text-secondary" : "size-4"} />
          Favorite
        </>}
      </button>
      {joinOpen && (
        <Dialog open onOpenChange={setJoinOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Join gameode to save favorites</DialogTitle>
              <DialogDescription>A free account keeps {name} and your other favorites on your profile.</DialogDescription>
            </DialogHeader>
            <div className="mt-2 grid gap-3">
              <Link to="/auth" search={{ mode: "signup" }} className="inline-flex min-h-11 items-center justify-center rounded-sm bg-primary px-4 text-sm font-bold text-primary-foreground visited:text-primary-foreground hover:opacity-90">Join for free</Link>
              <Link to="/auth" className="inline-flex min-h-11 items-center justify-center rounded-sm border border-border px-4 text-sm font-bold text-foreground visited:text-foreground hover:border-secondary">I already have an account</Link>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {toggle.error && <span role="alert" className={compact ? "absolute right-0 top-full z-30 mt-1 block w-48 rounded-sm border border-destructive bg-popover p-2 text-xs text-destructive shadow-lg" : "mt-2 block text-xs text-destructive"}>{toggle.error.message}</span>}
    </span>
  );
}
