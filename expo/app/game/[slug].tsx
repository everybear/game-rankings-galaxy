import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { SymbolView } from "expo-symbols";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Art, WIDE } from "@/components/Art";
import { GameRatingSheet, type MyGameRating } from "@/components/GameRatingSheet";
import { LoadError, Row, SectionTitle, Skeleton } from "@/components/Screen";
import { Button } from "@/components/ui/Button";
import { useAccount } from "@/lib/account";
import { ApiError, getGame } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function GameScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { userId, isFavorite, toggleFavorite, askToJoin } = useAccount();
  // Loaded again when someone signs in, so their own rating shows up.
  const loaded = useLoad(() => getGame({ slug }), `game:${slug}:${userId ?? ""}`);
  const [rating, setRating] = useState(false);
  // The rating saved or removed on this visit; undefined until then, when the loaded one counts.
  const [changed, setChanged] = useState<MyGameRating | null | undefined>(undefined);
  const data = loaded.data;

  if (!data) {
    if (loaded.error) {
      const missing = loaded.error instanceof ApiError && loaded.error.status === 404;
      return (
        <View className="flex-1 bg-background">
          {missing ? <Text className="px-margin py-group text-[17px] leading-[24px] text-foreground">This game is no longer on gameode.</Text> : <LoadError what="This game" error={loaded.error} onRetry={loaded.reload} />}
        </View>
      );
    }
    return (
      <View className="flex-1 gap-item bg-background">
        <Skeleton style={{ aspectRatio: WIDE, borderRadius: 0 }} />
        <Skeleton className="mx-margin" style={{ height: 42, width: "70%" }} />
        <Skeleton className="mx-margin" style={{ height: 96 }} />
      </View>
    );
  }

  const { game, lists, score } = data;
  const favorite = isFavorite("game", game.id);
  const mine = changed === undefined ? data.myRating ?? null : changed;
  const chevron = <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={c.mutedForeground} />;
  const facts = [game.releaseYear ? String(game.releaseYear) : null, ...game.genres, ...(game.platforms ?? [])].filter((fact): fact is string => !!fact);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + space.group }}>
      <Art uri={game.wide} fallback={game.cover} ratio={WIDE} label={game.title} />
      <View className="gap-item px-margin pt-inset">
        <Text accessibilityRole="header" className="font-display text-[34px] uppercase leading-[42px] text-foreground">{game.title}</Text>
        {facts.length ? <Text className="text-[15px] leading-[20px] text-muted-foreground">{facts.join(", ")}</Text> : null}
        {score.average !== null ? (
          <Text className="text-[15px] leading-[20px] text-foreground">
            <Text className="font-display text-[22px] text-primary">{score.average.toFixed(1)}</Text> from {score.ratings} shared {score.ratings === 1 ? "rating" : "ratings"}
          </Text>
        ) : null}
        {game.summary ? <Text className="text-[17px] leading-[24px] text-foreground">{game.summary}</Text> : null}
        {game.storeUrl && game.storeLabel ? (
          <View className="mt-stack gap-inline">
            <Button onPress={() => void Linking.openURL(game.storeUrl ?? "")}>{game.storeLabel}</Button>
            {game.affiliate ? <Text className="text-[13px] leading-[18px] text-muted-foreground">gameode may earn a commission from this link.</Text> : null}
          </View>
        ) : null}
        <View className="flex-row gap-stack">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: favorite }}
            onPress={() => toggleFavorite("game", game.id, game.title)}
            className="min-h-[44px] flex-1 flex-row items-center justify-center gap-stack rounded-control bg-secondary px-inset active:opacity-80"
          >
            <SymbolView {...symbolProps(favorite ? "heart.fill" : "heart")} size={18} tintColor={favorite ? c.accent : c.foreground} />
            <Text className="text-[15px] font-semibold text-foreground">Favorite</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => (userId ? router.push({ pathname: "/add-to-list", params: { gameId: game.id, title: game.title } }) : router.push("/sign-in"))}
            className="min-h-[44px] flex-1 flex-row items-center justify-center gap-stack rounded-control bg-secondary px-inset active:opacity-80"
          >
            <SymbolView {...symbolProps("plus")} size={18} tintColor={c.foreground} />
            <Text className="text-[15px] font-semibold text-foreground">Add to a list</Text>
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={mine ? `Your rating: ${mine.rating} of 5. Change it` : "Rate this game"}
          onPress={() => (userId ? setRating(true) : askToJoin("rate"))}
          className="min-h-[44px] flex-row items-center justify-center gap-stack rounded-control bg-secondary px-inset active:opacity-80"
        >
          <SymbolView {...symbolProps(mine ? "star.fill" : "star")} size={18} tintColor={mine ? c.primary : c.foreground} />
          <Text className="text-[15px] font-semibold text-foreground">{mine ? `Your rating: ${mine.rating} of 5` : "Rate this game"}</Text>
        </Pressable>
      </View>
      {lists.length ? (
        <View className="mt-group">
          <SectionTitle className="mb-stack px-margin">On these lists</SectionTitle>
          {lists.map((list) => (
            <Row key={list.slug} title={list.title} detail={list.category} trailing={chevron} onPress={() => router.push({ pathname: "/list/[slug]", params: { slug: list.slug } })} />
          ))}
        </View>
      ) : null}
      <GameRatingSheet open={rating} gameId={game.id} title={game.title} current={mine} onClose={() => setRating(false)} onSaved={setChanged} />
    </ScrollView>
  );
}
