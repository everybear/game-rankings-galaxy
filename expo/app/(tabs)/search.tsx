import { Link, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Art, TALL } from "@/components/Art";
import { GameTile } from "@/components/GameTile";
import { LoadError, ScreenTitle, SectionTitle, Skeleton } from "@/components/Screen";
import { Input } from "@/components/ui/Input";
import { useAccount } from "@/lib/account";
import { getGamePicks, listBestOfLists, listGames } from "@/lib/api.gen";
import { useColumns } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { useTabPadding } from "@/lib/tab-padding";
import { radius, space } from "@/lib/theme";
import type { Game, ListCard } from "@/lib/types";
import { useLoad } from "@/lib/use-load";

type Item =
  | { key: string; kind: "heading"; title: string; detail?: string }
  | { key: string; kind: "list"; list: ListCard }
  | { key: string; kind: "game"; game: Game }
  | { key: string; kind: "tiles"; games: Game[] }
  | { key: string; kind: "note"; text: string };

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const pad = useTabPadding();
  const { userId } = useAccount();
  const { columns, width } = useColumns(150);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  // A link into search (Santa's winter lists) arrives with its words already typed.
  const { q, at } = useLocalSearchParams<{ q?: string; at?: string }>();
  useEffect(() => {
    if (!q) return;
    setText(q);
    setTerm(q.trim());
  }, [q, at]);
  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const picks = useLoad(() => getGamePicks({ limit: 12 }), `picks:${userId ?? ""}`);
  const found = useLoad(
    async () => (term.length < 2 ? null : Promise.all([listBestOfLists({ q: term, limit: 8 }), listGames({ q: term, sort: "newest", limit: 20 })]).then(([l, g]) => ({ lists: l.lists, games: g.games }))),
    `search:${term}`,
  );

  const items: Item[] = [];
  const searching = term.length >= 2;
  if (searching && found.data) {
    if (found.data.lists.length) {
      items.push({ key: "h-lists", kind: "heading", title: "Lists" });
      for (const list of found.data.lists) items.push({ key: `l-${list.id}`, kind: "list", list });
    }
    if (found.data.games.length) {
      items.push({ key: "h-games", kind: "heading", title: "Games" });
      for (const game of found.data.games) items.push({ key: `g-${game.id}`, kind: "game", game });
    }
    if (!items.length) items.push({ key: "none", kind: "note", text: `Nothing found for “${term}”. Try a shorter name or a genre.` });
  } else if (!searching && picks.data?.games.length) {
    items.push({ key: "h-picks", kind: "heading", title: picks.data.heading, detail: picks.data.reason });
    for (let i = 0; i < picks.data.games.length; i += columns) items.push({ key: `t-${i}`, kind: "tiles", games: picks.data.games.slice(i, i + columns) });
    if (!picks.data.personal) items.push({ key: "hint", kind: "note", text: userId ? "Heart a few games and this turns into picks that match your taste." : "Sign in and heart a few games to get picks that match your taste." });
  }

  const waiting = searching ? found.loading && !found.data : picks.loading && !picks.data;
  const failed = searching ? found.error : picks.error;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <View className="gap-item px-margin pb-item" style={{ paddingTop: insets.top + space.inset }}>
        <ScreenTitle>Search</ScreenTitle>
        <Input
          value={text}
          onChangeText={setText}
          placeholder="Games, lists or genres"
          accessibilityLabel="Search games and lists"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>
      <FlatList
        {...keyboardScrollProps}
        data={items}
        keyExtractor={(item) => item.key}
        contentContainerStyle={{ paddingBottom: pad.paddingBottom }}
        ListEmptyComponent={
          waiting ? (
            <View className="gap-item px-margin pt-inset">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} style={{ height: 56 }} />
              ))}
            </View>
          ) : failed ? (
            <LoadError what={searching ? "Your search" : "Game picks"} error={failed} onRetry={searching ? found.reload : picks.reload} />
          ) : undefined
        }
        renderItem={({ item }) => {
          if (item.kind === "heading") {
            return (
              <View className="gap-inline px-margin pb-item pt-inset">
                <SectionTitle>{item.title}</SectionTitle>
                {item.detail ? <Text className="text-[15px] leading-[20px] text-muted-foreground">{item.detail}</Text> : null}
              </View>
            );
          }
          if (item.kind === "note") return <Text className="px-margin py-inset text-[15px] leading-[22px] text-muted-foreground">{item.text}</Text>;
          if (item.kind === "tiles") {
            return (
              <View className="mb-margin flex-row gap-item px-margin">
                {item.games.map((game) => (
                  <GameTile key={game.id} game={game} width={width} />
                ))}
              </View>
            );
          }
          if (item.kind === "list") {
            return (
              <Link href={{ pathname: "/list/[slug]", params: { slug: item.list.slug } }} asChild>
                <Pressable className="min-h-[56px] justify-center px-margin py-stack active:bg-secondary">
                  <Text className="text-[17px] font-semibold leading-[22px] text-foreground">{item.list.title}</Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">{item.list.category}</Text>
                </Pressable>
              </Link>
            );
          }
          return (
            <Link href={{ pathname: "/game/[slug]", params: { slug: item.game.slug } }} asChild>
              <Pressable className="min-h-[64px] flex-row items-center gap-item px-margin py-stack active:bg-secondary">
                <Art uri={item.game.cover} fallback={item.game.wide} ratio={TALL} radius={radius.control / 2} style={{ width: 40 }} />
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px] text-foreground">{item.game.title}</Text>
                  <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">{[item.game.releaseYear ? String(item.game.releaseYear) : "", ...item.game.genres.slice(0, 2), ...(item.game.platforms ?? []).slice(0, 2)].filter(Boolean).join(" · ")}</Text>
                </View>
              </Pressable>
            </Link>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}
