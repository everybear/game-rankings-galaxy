import { Link, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { FlatList, Linking, Pressable, Share, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Art, WIDE } from "@/components/Art";
import { HeartButton } from "@/components/HeartButton";
import { RateStars, readerScore, useSettled } from "@/components/RateStars";
import { LoadError, Skeleton } from "@/components/Screen";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { ApiError, type GetBestOfListOutput, getBestOfList, rateList, rateListGame } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { sampleDataOn } from "@/lib/sample-data";
import { symbolProps } from "@/lib/symbols";
import { radius, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Entry = GetBestOfListOutput["entries"][number];

/** Key for the whole list's own rating; game ratings are keyed by title, and no title is empty. */
const WHOLE_LIST = "";

/** Stars for one game on the list. The rating shows at once and is saved once the finger rests. */
function EntryStars({ entry, stars, onRate }: { entry: Entry; stars: number; onRate: (title: string, stars: number) => void }) {
  return (
    <View className="gap-inline rounded-control bg-card p-inset">
      <Text className="text-[13px] font-semibold uppercase leading-[18px] tracking-widest text-muted-foreground">{stars ? "Your rating" : "Rate this game"}</Text>
      <RateStars value={stars} onChange={(n) => onRate(entry.title, n)} label={`Rate ${entry.title}`} />
      <Text className="text-[13px] leading-[18px] text-muted-foreground">{readerScore(entry.score)}</Text>
    </View>
  );
}

function EntryBlock({ entry, stars, onRate }: { entry: Entry; stars: number; onRate: (title: string, stars: number) => void }) {
  const art = <Art uri={entry.image} ratio={WIDE} radius={radius.control} />;
  return (
    <View className="mb-group gap-item px-margin">
      <View className="flex-row items-center gap-item">
        <Text className="font-display text-[34px] leading-[42px] text-primary" accessibilityLabel={`Number ${entry.rank}`}>
          {String(entry.rank).padStart(2, "0")}
        </Text>
        <Text className="flex-1 font-display text-[22px] uppercase leading-[28px] text-foreground">{entry.title}</Text>
        {entry.gameId ? <HeartButton kind="game" id={entry.gameId} name={entry.title} /> : null}
      </View>
      {entry.gameSlug ? (
        <Link href={{ pathname: "/game/[slug]", params: { slug: entry.gameSlug } }} asChild>
          <Pressable accessibilityLabel={`Open ${entry.title}`} className="active:opacity-80">{art}</Pressable>
        </Link>
      ) : (
        art
      )}
      {entry.platforms ? <Text className="text-[13px] leading-[18px] text-muted-foreground">{entry.platforms}</Text> : null}
      {entry.blurb ? <Text className="text-[17px] leading-[24px] text-foreground">{entry.blurb}</Text> : null}
      {entry.storeUrl && entry.storeLabel ? (
        <View className="items-start gap-inline">
          <Button variant="tinted" onPress={() => void Linking.openURL(entry.storeUrl ?? "")}>{entry.storeLabel}</Button>
          {entry.affiliate ? <Text className="text-[13px] leading-[18px] text-muted-foreground">gameode may earn a commission from this link.</Text> : null}
        </View>
      ) : null}
      <EntryStars entry={entry} stars={stars} onRate={onRate} />
    </View>
  );
}

export default function ListScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { userId, isFavorite, toggleFavorite } = useAccount();
  const toast = useToast();
  // Loaded again when someone signs in, so the stars they already gave show up.
  const list = useLoad(() => getBestOfList({ slug }), `list:${slug}:${userId ?? ""}`);
  const data = list.data;
  // Stars given on this visit, by game title; they win over what the list was loaded with.
  const [given, setGiven] = useState<Record<string, number>>({});
  const [listStars, setListStars] = useState<number | null>(null);
  const [listScore, setListScore] = useState<GetBestOfListOutput["listScore"]>(undefined);
  const listId = data?.id ?? "";
  // Store screenshots: the made-up member shows a few stars already given, and nothing is saved.
  const sample = sampleDataOn();
  const settle = useSettled((key, stars) => {
    if (!listId || sample) return;
    if (key === WHOLE_LIST) {
      rateList({ listId, rating: stars })
        .then((saved) => { setListScore(saved.score); toast.show({ message: `Saved: ${stars} of 5 for this list` }); })
        .catch(() => { setListStars(null); toast.show({ message: "Your rating could not be saved" }); });
      return;
    }
    rateListGame({ listId, entryTitle: key, rating: stars })
      .then(() => toast.show({ message: `Saved: ${stars} of 5 for ${key}` }))
      .catch(() => {
        setGiven((before) => { const after = { ...before }; delete after[key]; return after; });
        toast.show({ message: "Your rating could not be saved" });
      });
  });
  const rateGame = (title: string, stars: number) => {
    setGiven((before) => ({ ...before, [title]: stars }));
    settle(title, stars);
  };

  if (!data) {
    if (list.error) {
      const missing = list.error instanceof ApiError && list.error.status === 404;
      return (
        <View className="flex-1 bg-background">
          {missing ? <Text className="px-margin py-group text-[17px] leading-[24px] text-foreground">This list is no longer on gameode.</Text> : <LoadError what="This list" error={list.error} onRetry={list.reload} />}
        </View>
      );
    }
    return (
      <View className="flex-1 gap-item bg-background px-margin pt-inset">
        <Skeleton style={{ height: 42, width: "80%" }} />
        <Skeleton style={{ height: 72 }} />
        <Skeleton style={{ aspectRatio: WIDE, borderRadius: radius.control }} />
      </View>
    );
  }

  const favorite = isFavorite("list", data.id);
  const myListStars = listStars ?? data.myListRating ?? (sample ? 5 : 0);
  const header = (
    <View className="mb-group gap-item px-margin">
      <Text className="text-[13px] font-semibold uppercase leading-[18px] tracking-widest text-primary">{data.category}</Text>
      <Text accessibilityRole="header" className="font-display text-[34px] uppercase leading-[42px] text-foreground">{data.title}</Text>
      {data.dek ? <Text className="text-[17px] leading-[24px] text-muted-foreground">{data.dek}</Text> : null}
      {data.byline ? <Text className="text-[13px] leading-[18px] text-muted-foreground">By {data.byline}</Text> : null}
      <View className="mt-stack flex-row gap-stack">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: favorite }}
          onPress={() => toggleFavorite("list", data.id, data.title)}
          className="min-h-[44px] flex-row items-center gap-stack rounded-control bg-secondary px-inset active:opacity-80"
        >
          <SymbolView {...symbolProps(favorite ? "heart.fill" : "heart")} size={18} tintColor={favorite ? c.accent : c.foreground} />
          <Text className="text-[15px] font-semibold text-foreground">Favorite</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void Share.share({ message: `${data.title} on gameode\n${data.webUrl}` }).catch(() => {})}
          className="min-h-[44px] flex-row items-center gap-stack rounded-control bg-secondary px-inset active:opacity-80"
        >
          <SymbolView {...symbolProps("square.and.arrow.up")} size={18} tintColor={c.foreground} />
          <Text className="text-[15px] font-semibold text-foreground">Share</Text>
        </Pressable>
      </View>
      <View className="mt-stack gap-inline rounded-control bg-card p-inset">
        <Text className="font-display text-[20px] uppercase leading-[26px] text-foreground">{myListStars ? "Your rating of this list" : "Rate this list"}</Text>
        <RateStars value={myListStars} onChange={(stars) => { setListStars(stars); settle(WHOLE_LIST, stars); }} label="Rate this list" size={34} />
        <Text className="text-[13px] leading-[18px] text-muted-foreground">{readerScore(listScore === undefined ? data.listScore : listScore)}</Text>
      </View>
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      data={data.entries}
      keyExtractor={(entry) => `${entry.rank}-${entry.title}`}
      renderItem={({ item }) => <EntryBlock entry={item} stars={given[item.title] ?? item.myRating ?? (sample ? Math.max(3, 6 - item.rank) : 0)} onRate={rateGame} />}
      extraData={given}
      ListHeaderComponent={header}
      ListEmptyComponent={<Text className="px-margin text-[15px] leading-[22px] text-muted-foreground">This list has no games yet.</Text>}
      contentContainerStyle={{ ...readable, paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
    />
  );
}
