import { ActivityIndicator, FlatList, RefreshControl, View } from "react-native";

import { ChristmasRow } from "@/components/ChristmasRow";
import { GameTile } from "@/components/GameTile";
import { ListCardRow } from "@/components/ListCardRow";
import { RestingSanta } from "@/components/RestingSanta";
import { RunningSanta } from "@/components/RunningSanta";
import { SantaHat } from "@/components/SantaHat";
import { SuggestionNotices } from "@/components/SuggestionNotices";
import { WishlistPrompt } from "@/components/WishlistPrompt";
import { LoadError, ScreenTitle, SectionTitle, Skeleton } from "@/components/Screen";
import { Shelf } from "@/components/ui/Shelf";
import { useAccount } from "@/lib/account";
import { getGamePicks, listBestOfLists } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useTabPadding } from "@/lib/tab-padding";
import { radius, space, useThemeColors } from "@/lib/theme";
import { useLoad, usePaged } from "@/lib/use-load";

const COVER = 124;

export default function ListsScreen() {
  const pad = useTabPadding();
  const c = useThemeColors();
  const { userId } = useAccount();
  const lists = usePaged((offset) => listBestOfLists({ offset, limit: 12 }).then((r) => ({ items: r.lists, nextOffset: r.nextOffset })), "lists");
  const picks = useLoad(() => getGamePicks({ limit: 12 }), `picks:${userId ?? ""}`);

  const header = (
    <View>
      <View className="px-margin pt-inset">
        <View>
          <ScreenTitle>Best-of lists</ScreenTitle>
          <SantaHat />
        </View>
      </View>
      <SuggestionNotices className="mx-margin mt-group" />
      <WishlistPrompt className="mx-margin mt-group" />
      {picks.loading && !picks.data ? (
        <View className="mt-group flex-row gap-item px-margin">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} style={{ width: COVER, height: COVER * 1.5, borderRadius: radius.control }} />
          ))}
        </View>
      ) : picks.data?.games.length ? (
        <View className="mt-group gap-item">
          <SectionTitle className="px-margin">{picks.data.heading}</SectionTitle>
          <Shelf
            data={picks.data.games}
            keyExtractor={(game) => game.id}
            itemWidth={COVER}
            accessibilityLabel={picks.data.heading}
            renderItem={(game) => <GameTile game={game} width={COVER} showGenres={false} />}
          />
        </View>
      ) : null}
      <ChristmasRow />
      <SectionTitle className="mb-item mt-group px-margin">Fresh lists</SectionTitle>
    </View>
  );

  return (
    <View className="flex-1 bg-background">
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="never"
      data={lists.items}
      keyExtractor={(list) => list.id}
      renderItem={({ item }) => <ListCardRow list={item} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        lists.loading ? (
          <View className="gap-group px-margin">
            {[0, 1].map((i) => (
              <View key={i} className="gap-item">
                <Skeleton style={{ aspectRatio: 460 / 215, borderRadius: radius.card }} />
                <Skeleton style={{ height: 28, width: "70%" }} />
              </View>
            ))}
          </View>
        ) : lists.error ? (
          <LoadError what="The lists" error={lists.error} onRetry={lists.refresh} />
        ) : undefined
      }
      ListFooterComponent={lists.loadingMore ? <ActivityIndicator color={c.mutedForeground} /> : undefined}
      onEndReached={lists.loadMore}
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl refreshing={lists.refreshing} onRefresh={() => { void lists.refresh(); void picks.reload(); }} tintColor={c.mutedForeground} />}
      contentContainerStyle={{ ...readable, ...pad, gap: 0, minHeight: space.hero }}
    />
    <RunningSanta />
    <RestingSanta />
    </View>
  );
}
