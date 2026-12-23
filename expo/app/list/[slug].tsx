import { Link, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Linking, Pressable, Share, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Art, WIDE } from "@/components/Art";
import { HeartButton } from "@/components/HeartButton";
import { LoadError, Skeleton } from "@/components/Screen";
import { Button } from "@/components/ui/Button";
import { useAccount } from "@/lib/account";
import { ApiError, type GetBestOfListOutput, getBestOfList } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { radius, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Entry = GetBestOfListOutput["entries"][number];

function EntryBlock({ entry }: { entry: Entry }) {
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
    </View>
  );
}

export default function ListScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { isFavorite, toggleFavorite } = useAccount();
  const list = useLoad(() => getBestOfList({ slug }), `list:${slug}`);
  const data = list.data;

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
          <Text className="text-[15px] font-semibold text-foreground">{favorite ? "In your favorites" : "Favorite"}</Text>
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
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      data={data.entries}
      keyExtractor={(entry) => `${entry.rank}-${entry.title}`}
      renderItem={({ item }) => <EntryBlock entry={item} />}
      ListHeaderComponent={header}
      ListEmptyComponent={<Text className="px-margin text-[15px] leading-[22px] text-muted-foreground">This list has no games yet.</Text>}
      contentContainerStyle={{ ...readable, paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
    />
  );
}
