import { Link, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Art, TALL } from "@/components/Art";
import { Comments } from "@/components/Comments";
import { LoadError, ScreenTitle, Skeleton } from "@/components/Screen";
import { ApiError, getMemberList } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { radius, space, useThemeColors } from "@/lib/theme";
import { usePaged } from "@/lib/use-load";

type Info = { title: string; description: string; username: string; gameCount: number };

/** A game list another gamer shares on their profile, with its comments. */
export default function MemberListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const [info, setInfo] = useState<Info | null>(null);
  const games = usePaged(async (offset) => {
    const page = await getMemberList({ id, offset, limit: 40 });
    setInfo({ title: page.title, description: page.description, username: page.username, gameCount: page.gameCount });
    return { items: page.games, nextOffset: page.nextOffset };
  }, `member-list:${id}`);

  if (!info) {
    if (games.error) {
      const gone = games.error instanceof ApiError && games.error.status === 404;
      return (
        <View className="flex-1 bg-background">
          {gone ? <Text className="px-margin py-group text-[17px] leading-[24px] text-foreground">This list is no longer shared.</Text> : <LoadError what="This list" error={games.error} onRetry={() => void games.refresh()} />}
        </View>
      );
    }
    return (
      <View className="flex-1 gap-item bg-background px-margin pt-inset">
        <Skeleton style={{ height: 42, width: "70%" }} />
        {[0, 1, 2].map((i) => <Skeleton key={i} style={{ height: 64 }} />)}
      </View>
    );
  }

  const header = (
    <View className="mb-item px-margin">
      <ScreenTitle>{info.title}</ScreenTitle>
      <Pressable accessibilityRole="link" accessibilityLabel={`Open ${info.username}'s profile`} onPress={() => router.push({ pathname: "/member/[username]", params: { username: info.username } })} className="min-h-[44px] justify-center self-start active:opacity-70">
        <Text className="text-[15px] leading-[20px] text-muted-foreground">
          By <Text className="font-semibold text-primary">@{info.username}</Text>, {info.gameCount} {info.gameCount === 1 ? "game" : "games"}
        </Text>
      </Pressable>
      {info.description ? <Text className="text-[17px] leading-[24px] text-foreground">{info.description}</Text> : null}
    </View>
  );
  const footer = (
    <View className="mt-item px-margin">
      {games.loadingMore ? <ActivityIndicator color={c.mutedForeground} /> : null}
      <Comments target={{ listId: id }} startOpen />
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        {...keyboardScrollProps}
        className="flex-1 bg-background"
        data={games.items}
        keyExtractor={(game) => game.id}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={<Text className="px-margin py-stack text-[15px] leading-[22px] text-muted-foreground">No games on this list yet.</Text>}
        renderItem={({ item }) => (
          <Link href={{ pathname: "/game/[slug]", params: { slug: item.slug } }} asChild>
            <Pressable className="min-h-[72px] flex-row items-center gap-item px-margin py-stack active:bg-secondary">
              <Art uri={item.cover} fallback={item.wide} ratio={TALL} radius={radius.control / 2} style={{ width: 40 }} />
              <View className="flex-1">
                <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px] text-foreground">{item.title}</Text>
                <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">{item.genres.slice(0, 3).join(", ")}</Text>
              </View>
            </Pressable>
          </Link>
        )}
        onEndReached={games.loadMore}
        onEndReachedThreshold={0.6}
        contentContainerStyle={{ ...readable, paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
      />
    </KeyboardAvoidingView>
  );
}
