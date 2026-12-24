import { router } from "expo-router";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { JoinPrompt } from "@/components/JoinPrompt";
import { useToast } from "@/components/ui/Toast";
import { type GetMeOutput, getMe, listMyFavoriteIds, setFavorite } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { sampleAccount, useSampleData } from "@/lib/sample-data";
import { useSession } from "@/lib/supabase-auth";

type Kind = "game" | "list";
type Account = {
  /** False until the saved session has been read. */
  ready: boolean;
  userId: string | null;
  email: string | null;
  me: GetMeOutput | null;
  meFailed: boolean;
  refreshMe: () => Promise<void>;
  isFavorite: (kind: Kind, id: string) => boolean;
  /** Hearts at once and saves behind; signed-out people get a pop-up inviting them to join. */
  toggleFavorite: (kind: Kind, id: string, name: string) => void;
  /** Opens the pop-up inviting a signed-out person to join, worded for what they tried to do. */
  askToJoin: (reason: "favorite" | "rate") => void;
};

const AccountContext = createContext<Account | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  const userId = session?.user.id ?? null;
  const [me, setMe] = useState<GetMeOutput | null>(null);
  const [meFailed, setMeFailed] = useState(false);
  const [games, setGames] = useState<ReadonlySet<string>>(new Set());
  const [lists, setLists] = useState<ReadonlySet<string>>(new Set());
  const current = useRef(userId);
  current.current = userId;
  const toast = useToast();
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinReason, setJoinReason] = useState<"favorite" | "rate">("favorite");
  const askToJoin = useCallback((reason: "favorite" | "rate") => { setJoinReason(reason); setJoinOpen(true); }, []);

  const refreshMe = useCallback(async () => {
    const who = current.current;
    if (!who) return;
    try {
      const data = await getMe();
      if (current.current !== who) return;
      setMe(data);
      setMeFailed(false);
    } catch {
      if (current.current === who) setMeFailed(true);
    }
  }, []);

  useEffect(() => {
    setMe(null);
    setMeFailed(false);
    setGames(new Set());
    setLists(new Set());
    if (!userId) return;
    void refreshMe();
    listMyFavoriteIds()
      .then((ids) => {
        if (current.current !== userId) return;
        setGames(new Set(ids.games));
        setLists(new Set(ids.lists));
      })
      .catch(() => { /* Hearts show empty until the next launch; toggling still saves. */ });
  }, [userId, refreshMe]);

  const isFavorite = useCallback((kind: Kind, id: string) => (kind === "game" ? games : lists).has(id), [games, lists]);

  const toggleFavorite = useCallback(
    (kind: Kind, id: string, name: string) => {
      if (!current.current) {
        askToJoin("favorite");
        return;
      }
      const on = !(kind === "game" ? games : lists).has(id);
      const apply = (value: boolean) =>
        (kind === "game" ? setGames : setLists)((before) => {
          const after = new Set(before);
          if (value) after.add(id);
          else after.delete(id);
          return after;
        });
      apply(on);
      tick();
      setFavorite({ kind, id, on })
        .then(() => refreshMe())
        .catch(() => {
          apply(!on);
          toast.show({ message: `${name} could not be saved to your favorites` });
        });
    },
    [games, lists, refreshMe, toast, askToJoin],
  );

  const sample = useSampleData();
  const value = useMemo<Account>(
    () => sample
      // Store screenshots: a made-up member stands in for the signed-in account.
      ? { ready: true, userId: sampleAccount.userId, email: sampleAccount.email, me: sampleAccount.me, meFailed: false, refreshMe: async () => {}, isFavorite: (kind, id) => kind === "game" && sampleAccount.favoriteGameIds.has(id), toggleFavorite, askToJoin }
      : ({ ready: !loading, userId, email: session?.user.email ?? null, me, meFailed, refreshMe, isFavorite, toggleFavorite, askToJoin }),
    [sample, loading, userId, session?.user.email, me, meFailed, refreshMe, isFavorite, toggleFavorite, askToJoin],
  );
  const leave = (mode?: "signup") => {
    setJoinOpen(false);
    router.push(mode ? { pathname: "/sign-in", params: { mode } } : "/sign-in");
  };
  return (
    <AccountContext.Provider value={value}>
      {children}
      <JoinPrompt open={joinOpen} reason={joinReason} onClose={() => setJoinOpen(false)} onJoin={() => leave("signup")} onSignIn={() => leave()} />
    </AccountContext.Provider>
  );
}

export function useAccount(): Account {
  const account = useContext(AccountContext);
  if (!account) throw new Error("useAccount needs AccountProvider");
  return account;
}
