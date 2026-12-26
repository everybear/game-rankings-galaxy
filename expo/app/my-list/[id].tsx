import { Link, router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Art, TALL } from "@/components/Art";
import { Comments } from "@/components/Comments";
import { LoadError, ScreenTitle, Skeleton } from "@/components/Screen";
import { Toggle } from "@/components/native";
import { Lights } from "@/components/WishlistPrompt";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { leave } from "@/lib/leave";
import { deleteMyList, getMyList, listGames, listWishlistIdeas, updateMyList } from "@/lib/api.gen";
import { keyboardScrollProps } from "@/lib/motion";
import { isWishlist } from "@/lib/seasonal";
import { profileLink } from "@/lib/site";
import { readable } from "@/lib/layout";
import { sampleDataOn, sampleMyList } from "@/lib/sample-data";
import { symbolProps } from "@/lib/symbols";
import { radius, space, useThemeColors } from "@/lib/theme";
import type { Game } from "@/lib/types";
import { usePaged } from "@/lib/use-load";

type Info = { title: string; isPublic: boolean; gameCount: number };

export default function MyListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { me, refreshMe } = useAccount();
  const [info, setInfo] = useState<Info | null>(null);
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const games = usePaged(async (offset) => {
    const page = (sampleDataOn() ? sampleMyList(id) : null) ?? (await getMyList({ id, offset, limit: 40 }));
    setInfo({ title: page.title, isPublic: page.isPublic, gameCount: page.gameCount });
    if (offset === 0) setRemoved(new Set());
    return { items: page.games, nextOffset: page.nextOffset };
  }, `my-list:${id}`);

  // Games are added right here: type a title, tap Add.
  const [text, setText] = useState("");
  const [found, setFound] = useState<Game[] | "failed" | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const term = text.trim();
  useEffect(() => {
    if (term.length < 2) { setFound(null); return; }
    let current = true;
    const wait = setTimeout(() => {
      listGames({ q: term, limit: 6 }).then((page) => { if (current) setFound(page.games); }).catch(() => { if (current) setFound("failed"); });
    }, 250);
    return () => { current = false; clearTimeout(wait); };
  }, [term]);

  // An achievement earned while this list is open (the first game on a wishlist, a fifth game) is announced right away.
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!me) return;
    const fresh = known.current ? me.achievements.filter((a) => !known.current?.has(a.id)) : [];
    known.current = new Set(me.achievements.map((a) => a.id));
    for (const a of fresh) toast.show({ message: `Achievement unlocked: ${a.title}`, symbol: "trophy", duration: 6000 });
  }, [me, toast]);
  // A wishlist offers trending games as tick boxes, so nobody has to think of a title first.
  const isWish = info ? isWishlist(info.title) : false;
  const [ideas, setIdeas] = useState<Game[]>([]);
  useEffect(() => {
    if (!isWish || sampleDataOn()) return;
    let current = true;
    listWishlistIdeas({ limit: 9 }).then((page) => { if (current) setIdeas(page.games); }).catch(() => undefined);
    return () => { current = false; };
  }, [isWish]);
  // Ticked games the loaded page may not show yet.
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  // Saves run one after another: each one rewrites the list's games, so two at once could lose a tick.
  const saves = useRef<Promise<unknown>>(Promise.resolve());
  const without = (set: ReadonlySet<string>, gameId: string) => { const after = new Set(set); after.delete(gameId); return after; };

  const keep = (summary: Info) => {
    setInfo({ title: summary.title, isPublic: summary.isPublic, gameCount: summary.gameCount });
    void refreshMe();
  };

  const remove = (game: Game) => {
    setRemoved((before) => new Set(before).add(game.id));
    setTicked((before) => without(before, game.id));
    saves.current = saves.current.then(() => updateMyList({ id, removeGameId: game.id }))
      .then((summary) => {
        keep(summary);
        // A reload that ran while this removal waited its turn may have brought the row back.
        setRemoved((before) => new Set(before).add(game.id));
        toast.show({
          message: `${game.title} removed`,
          action: {
            label: "Undo",
            onPress: () => {
              updateMyList({ id, addGameId: game.id }).then(keep).then(() => games.refresh()).catch(() => toast.show({ message: `${game.title} could not be put back` }));
            },
          },
        });
      })
      .catch(() => {
        setRemoved((before) => { const after = new Set(before); after.delete(game.id); return after; });
        toast.show({ message: `${game.title} could not be removed` });
      });
  };

  const onList = (gameId: string) => !removed.has(gameId) && (ticked.has(gameId) || games.items.some((game) => game.id === gameId));
  const tick = (game: Game) => {
    if (onList(game.id)) { remove(game); return; }
    setTicked((before) => new Set(before).add(game.id));
    setRemoved((before) => without(before, game.id));
    saves.current = saves.current.then(() => updateMyList({ id, addGameId: game.id }))
      .then((saved) => { keep(saved); return games.refresh(); })
      .catch(() => { setTicked((before) => without(before, game.id)); toast.show({ message: `${game.title} could not be added` }); });
  };

  const add = (game: Game) => {
    if (adding) return;
    setAdding(game.id);
    updateMyList({ id, addGameId: game.id })
      .then((saved) => {
        keep(saved);
        toast.show({ message: saved.added ? `${game.title} added` : `${game.title} is already on this list` });
        setText("");
        games.refresh();
      })
      .catch(() => toast.show({ message: `${game.title} could not be added` }))
      .finally(() => setAdding(null));
  };

  // Sharing sends the link to the member's profile, where shared lists are shown; a private list is switched to shared first.
  const send = async () => {
    if (!info || !me?.username) return;
    const link = profileLink(me.username);
    try {
      if (!info.isPublic) {
        keep(await updateMyList({ id, isPublic: true }));
        toast.show({ message: "Your list now shows on your profile" });
      }
    } catch {
      toast.show({ message: "Your list could not be shared. Please try again." });
      return;
    }
    Share.share({ message: `${info.title} on gameode: ${link}` }).catch(() => toast.show({ message: `Send this link: ${link}` }));
  };

  const share = (isPublic: boolean) => {
    if (!info) return;
    const before = info;
    setInfo({ ...info, isPublic });
    updateMyList({ id, isPublic }).then(keep).catch(() => { setInfo(before); toast.show({ message: "Your list could not be updated" }); });
  };

  const erase = () => {
    setDeleting(true);
    deleteMyList({ id })
      .then(async () => { await refreshMe(); toast.show({ message: "List deleted" }); leave(); })
      .catch(() => { setDeleting(false); toast.show({ message: "Your list could not be deleted" }); });
  };

  if (!info) {
    if (games.error) return <View className="flex-1 bg-background"><LoadError what="Your list" error={games.error} onRetry={games.refresh} /></View>;
    return (
      <View className="flex-1 gap-item bg-background px-margin pt-inset">
        <Skeleton style={{ height: 42, width: "70%" }} />
        {[0, 1, 2].map((i) => <Skeleton key={i} style={{ height: 64 }} />)}
      </View>
    );
  }

  const wishlist = isWishlist(info.title);
  const shown = games.items.filter((game) => !removed.has(game.id));
  const search = (
    <>
      <Input value={text} onChangeText={setText} placeholder={wishlist ? "Want something else? Type its name" : "Add a game: type its title"} accessibilityLabel="Find a game to add" returnKeyType="search" autoCorrect={false} />
      {term.length >= 2 ? (
        <View className="rounded-control border border-border">
          {found === null ? <Text className="p-item text-[15px] leading-[22px] text-muted-foreground">Searching…</Text>
            : found === "failed" ? <Text accessibilityRole="alert" className="p-item text-[15px] leading-[22px] text-destructive">Games could not be searched. Please try again.</Text>
            : found.length === 0 ? <Text className="p-item text-[15px] leading-[22px] text-muted-foreground">No game with that title is in our directory yet.</Text>
            : found.map((game) => (
              <View key={game.id} className="min-h-[52px] flex-row items-center gap-item pl-item pr-stack">
                <Text numberOfLines={1} className="flex-1 text-[17px] leading-[22px] text-foreground">{game.title}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Add ${game.title}`} disabled={adding !== null} onPress={() => add(game)} className="min-h-[44px] min-w-[64px] items-center justify-center rounded-control bg-primary/15 px-item active:bg-primary/20">
                  <Text className="text-[15px] font-semibold text-primary">{adding === game.id ? "Adding…" : "Add"}</Text>
                </Pressable>
              </View>
            ))}
        </View>
      ) : null}
    </>
  );
  const header = (
    <View className="mb-item gap-item px-margin">
      {wishlist ? (
        // The same festive card as the invitation: cranberry ground, thick holly-green border, lights wrapped around it.
        <View className="mt-stack gap-item rounded-card border-[3px] border-festive-green bg-festive-ground p-item">
          <Lights sides={ideas.length > 0 ? 12 : 4} />
          <View className="flex-row items-center gap-stack">
            <SymbolView {...symbolProps("gift")} size={24} tintColor={c.festiveLeaf} />
            <Text accessibilityRole="header" className="flex-1 font-display text-[24px] uppercase leading-[30px] text-foreground">My Christmas game <Text className="text-festive-red">wishlist</Text></Text>
          </View>
          <Text className="text-[15px] leading-[20px] text-foreground/75">Tap the games you are hoping to unwrap.</Text>
          {ideas.length > 0 ? (
            <View>
              <Text className="mb-stack text-[13px] font-semibold uppercase leading-[18px] text-foreground/75">Trending right now</Text>
              {/* Three cover cards a row; the whole card is the tick box. */}
              <View className="flex-row flex-wrap" style={{ marginHorizontal: -space.stack / 2 }}>
                {ideas.map((game) => {
                  const on = onList(game.id);
                  return (
                    <Pressable key={game.id} accessibilityRole="checkbox" aria-checked={on} accessibilityState={{ checked: on }} accessibilityLabel={game.title} onPress={() => tick(game)} className="mb-item active:opacity-70" style={{ width: "33.333%", paddingHorizontal: space.stack / 2 }}>
                      <View>
                        <Art uri={game.cover} fallback={game.wide} ratio={TALL} radius={radius.control} />
                        {on ? <View pointerEvents="none" className="rounded-control border-[3px] border-festive-leaf" style={StyleSheet.absoluteFill} /> : null}
                        <View pointerEvents="none" className={on ? "absolute right-[6px] top-[6px] h-[26px] w-[26px] items-center justify-center rounded-full border-2 border-festive-leaf bg-festive-green" : "absolute right-[6px] top-[6px] h-[26px] w-[26px] rounded-full border-2 border-festive-leaf bg-background/80"}>
                          {on ? <SymbolView {...symbolProps("checkmark")} size={13} tintColor={c.foreground} /> : null}
                        </View>
                      </View>
                      <Text numberOfLines={2} className={on ? "mt-[6px] text-[13px] font-semibold leading-[17px] text-foreground" : "mt-[6px] text-[13px] leading-[17px] text-foreground"}>{game.title}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
          {search}
        </View>
      ) : (
        <>
          <ScreenTitle>{info.title}</ScreenTitle>
          {search}
        </>
      )}
      {me?.username ? (wishlist ? (
        <Pressable accessibilityRole="button" onPress={() => void send()} className="min-h-[44px] items-center justify-center rounded-control bg-festive-green px-inset py-stack active:bg-festive-green/85">
          <Text className="text-[16px] font-semibold leading-[22px] text-foreground">Send my wishlist to someone</Text>
        </Pressable>
      ) : <Button variant="tinted" onPress={() => void send()}>Share this list</Button>) : null}
      <Toggle label={wishlist ? "Let other people see my wishlist" : "Show on my public profile"} detail={info.isPublic ? "Anyone with the link to your profile can see it." : "Only you can see this list."} value={info.isPublic} onChange={share} />
    </View>
  );
  const footer = (
    <View className="mt-group items-start gap-item px-margin">
      {games.loadingMore ? <ActivityIndicator color={c.mutedForeground} /> : null}
      {/* A shared list can be commented on by the member and their friends. */}
      {info.isPublic && !sampleDataOn() ? <View className="mb-item self-stretch"><Comments target={{ listId: id }} /></View> : null}
      {confirming ? (
        <>
          <Text className="text-[15px] leading-[22px] text-foreground">Delete “{info.title}” for good? This cannot be undone.</Text>
          <View className="flex-row gap-stack">
            <Pressable accessibilityRole="button" disabled={deleting} onPress={erase} className="min-h-[44px] items-center justify-center rounded-control bg-destructive px-inset active:opacity-80">
              <Text className="text-[15px] font-semibold text-destructive-foreground">{deleting ? "Deleting…" : "Delete list"}</Text>
            </Pressable>
            <Button variant="tinted" disabled={deleting} onPress={() => setConfirming(false)}>Keep it</Button>
          </View>
        </>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setConfirming(true)} className="min-h-[44px] justify-center active:opacity-70">
          <Text className="text-[17px] text-destructive">Delete this list</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
    <FlatList
      {...keyboardScrollProps}
      className="flex-1 bg-background"
      data={shown}
      keyExtractor={(game) => game.id}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ListEmptyComponent={
        <View className="items-start gap-item px-margin py-inset">
          <Text className="text-[15px] leading-[22px] text-muted-foreground">{wishlist ? "Nothing on your wishlist yet. Tap a game above, or type a name to find another." : "No games here yet. Type a game’s title above and tap Add."}</Text>
          <Button variant="tinted" onPress={() => router.push("/games")}>Browse all games</Button>
        </View>
      }
      renderItem={({ item, index }) => (
        <View className="min-h-[72px] flex-row items-center pl-margin pr-stack">
          <Link href={{ pathname: "/game/[slug]", params: { slug: item.slug } }} asChild>
            <Pressable className="flex-1 flex-row items-center gap-item py-stack active:opacity-70">
              <Art uri={item.cover} fallback={item.wide} ratio={TALL} radius={radius.control / 2} style={{ width: 40 }} />
              <View className="flex-1">
                {wishlist ? <Text className="font-display text-[13px] uppercase leading-[18px] tracking-widest text-festive-red">Wish {index + 1}</Text> : null}
                <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px] text-foreground">{item.title}</Text>
                {wishlist ? null : <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">{item.genres.slice(0, 3).join(", ")}</Text>}
              </View>
            </Pressable>
          </Link>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.title} from this list`} onPress={() => remove(item)} className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
            <SymbolView {...symbolProps("xmark")} size={18} tintColor={c.mutedForeground} />
          </Pressable>
        </View>
      )}
      onEndReached={games.loadMore}
      onEndReachedThreshold={0.6}
      contentContainerStyle={{ ...readable, paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
    />
    </KeyboardAvoidingView>
  );
}
