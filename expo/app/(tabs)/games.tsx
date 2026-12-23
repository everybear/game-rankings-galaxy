import { useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, View } from "react-native";

import { GameTile } from "@/components/GameTile";
import { Chip, LoadError, ScreenTitle, Skeleton } from "@/components/Screen";
import { listGames, type ListGamesInput } from "@/lib/api.gen";
import { useColumns } from "@/lib/layout";
import { useTabPadding } from "@/lib/tab-padding";
import { radius, space, useThemeColors } from "@/lib/theme";
import { usePaged } from "@/lib/use-load";

type Sort = NonNullable<ListGamesInput["sort"]>;
const sorts: { value: Sort; label: string }[] = [
  { value: "lists", label: "On most lists" },
  { value: "rated", label: "Top rated" },
  { value: "newest", label: "Newest" },
  { value: "az", label: "A to Z" },
];

export default function GamesScreen() {
  const pad = useTabPadding();
  const c = useThemeColors();
  const [sort, setSort] = useState<Sort>("lists");
  const { columns, width } = useColumns(150);
  const games = usePaged((offset) => listGames({ sort, offset, limit: 30 }).then((r) => ({ items: r.games, nextOffset: r.nextOffset })), `games:${sort}`);

  const header = (
    <View className="mb-inset">
      <View className="px-margin pt-inset">
        <ScreenTitle>Games</ScreenTitle>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.stack, paddingHorizontal: space.margin, paddingTop: space.item }}>
        {sorts.map((option) => (
          <Chip key={option.value} label={option.label} selected={sort === option.value} onPress={() => setSort(option.value)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <FlatList
      contentInsetAdjustmentBehavior="never"
      key={columns}
      className="flex-1 bg-background"
      data={games.items}
      numColumns={columns}
      keyExtractor={(game) => game.id}
      renderItem={({ item }) => <GameTile game={item} width={width} />}
      columnWrapperStyle={columns > 1 ? { gap: space.item, paddingHorizontal: space.margin, marginBottom: space.margin } : undefined}
      ListHeaderComponent={header}
      ListEmptyComponent={
        games.loading ? (
          <View className="flex-row flex-wrap gap-item px-margin">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} style={{ width, height: width * 1.5, borderRadius: radius.control }} />
            ))}
          </View>
        ) : games.error ? (
          <LoadError what="The games" error={games.error} onRetry={games.refresh} />
        ) : undefined
      }
      ListFooterComponent={games.loadingMore ? <ActivityIndicator color={c.mutedForeground} /> : undefined}
      onEndReached={games.loadMore}
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl refreshing={games.refreshing} onRefresh={games.refresh} tintColor={c.mutedForeground} />}
      contentContainerStyle={pad}
    />
  );
}
