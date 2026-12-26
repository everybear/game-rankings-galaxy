import { Link, router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, Text, View } from "react-native";
import { useState } from "react";

import { Art, TALL } from "@/components/Art";
import { GameTile } from "@/components/GameTile";
import { LoadError, Row, ScreenTitle, SectionTitle, Skeleton } from "@/components/Screen";
import { SuggestionNotices } from "@/components/SuggestionNotices";
import { UsernameForm } from "@/components/UsernameForm";
import { WishlistPrompt } from "@/components/WishlistPrompt";
import { Button } from "@/components/ui/Button";
import { Shelf } from "@/components/ui/Shelf";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/lib/account";
import { keyboardScrollProps } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { useTabPadding } from "@/lib/tab-padding";
import { radius, useThemeColors } from "@/lib/theme";
import type { MyList } from "@/lib/types";
import { isWishlist } from "@/lib/seasonal";

const COVER = 104;
const earnedDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

// Signing out here ends this phone's session only; the website and other devices stay signed in.
function SettingsRows({ signedIn }: { signedIn: boolean }) {
  const c = useThemeColors();
  const chevron = <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={c.mutedForeground} />;
  return (
    <View className="mt-group">
      <Row title="Privacy" trailing={chevron} onPress={() => router.push("/privacy")} />
      {signedIn ? <Row title="Sign out" onPress={() => void supabase.auth.signOut({ scope: "local" })} /> : null}
      {signedIn ? <Row title="Delete account" trailing={chevron} onPress={() => router.push("/delete-account")} /> : null}
    </View>
  );
}

function ListRow({ list }: { list: MyList }) {
  const c = useThemeColors();
  // The Christmas wishlist keeps its festive card among the other lists: cranberry ground, holly-green border, a gift by its name.
  const wish = isWishlist(list.title);
  return (
    <Link href={{ pathname: "/my-list/[id]", params: { id: list.id } }} asChild>
      <Pressable className={wish ? "mx-margin my-inline min-h-[72px] flex-row items-center gap-item rounded-card border-[3px] border-festive-green bg-festive-ground px-item py-stack active:opacity-80" : "min-h-[72px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"}>
        <View className="flex-row gap-inline">
          {[0, 1, 2].map((i) => (
            <Art key={i} uri={list.covers[i] ?? null} ratio={TALL} radius={radius.control / 2} style={{ width: 36 }} />
          ))}
        </View>
        <View className="flex-1">
          <Text numberOfLines={wish ? 2 : 1} className="text-[17px] font-semibold leading-[22px] text-foreground">{wish ? <>My Christmas game <Text className="text-festive-red">wishlist</Text></> : list.title}</Text>
          <Text className={wish ? "text-[13px] leading-[18px] text-foreground/75" : "text-[13px] leading-[18px] text-muted-foreground"}>
            {list.gameCount} {list.gameCount === 1 ? (wish ? "wish" : "game") : (wish ? "wishes" : "games")}, {list.isPublic ? "on your profile" : "only you"}
          </Text>
        </View>
        {wish ? <SymbolView {...symbolProps("gift")} size={22} tintColor={c.festiveLeaf} /> : null}
      </Pressable>
    </Link>
  );
}

export default function MeScreen() {
  const pad = useTabPadding();
  const c = useThemeColors();
  const { ready, userId, email, me, meFailed, refreshMe } = useAccount();
  const [refreshing, setRefreshing] = useState(false);

  if (ready && !userId) {
    return (
      <View className="flex-1 bg-background" style={pad}>
        <View className="gap-item px-margin pt-inset">
          <Text accessibilityRole="header" className="font-display text-[34px] uppercase leading-[42px] text-foreground">
            Make and share your ultimate game lists.
          </Text>
          <Text className="text-[17px] leading-[24px] text-muted-foreground">
            A free gameode account keeps your favorite games and your own game lists, here and on gameode.net.
          </Text>
          <Button className="mt-item" onPress={() => router.push({ pathname: "/sign-in", params: { mode: "signup" } })}>
            Create free account
          </Button>
          <Button variant="tinted" onPress={() => router.push("/sign-in")}>
            Sign in
          </Button>
        </View>
        <SettingsRows signedIn={false} />
      </View>
    );
  }

  const header = (
    <View>
      <View className="gap-inline px-margin pt-inset">
        <ScreenTitle>{me?.username ?? "Me"}</ScreenTitle>
        {email ? <Text className="text-[15px] leading-[20px] text-muted-foreground">{email}</Text> : null}
      </View>
      {!me ? (
        meFailed ? (
          <LoadError what="Your profile" onRetry={() => void refreshMe()} />
        ) : (
          <View className="gap-item px-margin pt-group">
            <Skeleton style={{ height: 150 }} />
            <Skeleton style={{ height: 56 }} />
          </View>
        )
      ) : (
        <>
          <SuggestionNotices className="mx-margin mt-group" />
          <View className="mt-item">
            <Row
              title="Friends"
              detail={me.friendRequests ? `${me.friendRequests} friend ${me.friendRequests === 1 ? "request" : "requests"} waiting` : "See the lists and ratings your friends share"}
              trailing={<SymbolView {...symbolProps("chevron.right")} size={16} tintColor={c.mutedForeground} />}
              onPress={() => router.push("/friends")}
            />
          </View>
          <SectionTitle className="mb-item mt-group px-margin">Favorite games</SectionTitle>
          {me.favoriteGames.length ? (
            <Shelf data={me.favoriteGames} keyExtractor={(g) => g.id} itemWidth={COVER} accessibilityLabel="Favorite games" renderItem={(game) => <GameTile game={game} width={COVER} showGenres={false} />} />
          ) : (
            <View className="items-start gap-item px-margin">
              <Text className="text-[15px] leading-[22px] text-muted-foreground">Games you heart show up here.</Text>
              <Button variant="tinted" onPress={() => router.push("/games")}>Find games</Button>
            </View>
          )}
          <SectionTitle className="mb-item mt-group px-margin">My game lists</SectionTitle>
          {me.username ? <WishlistPrompt className="mx-margin mb-item" /> : null}
          {me.username ? (
            <View className="items-start px-margin pb-stack">
              <Button variant="tinted" onPress={() => router.push("/add-to-list")}>New game list</Button>
            </View>
          ) : (
            <View className="px-margin">
              <UsernameForm />
            </View>
          )}
        </>
      )}
    </View>
  );

  const footer = (
    <View>
      {me?.favoriteLists.length ? (
        <>
          <SectionTitle className="mb-item mt-group px-margin">Favorite lists</SectionTitle>
          {me.favoriteLists.map((list) => (
            <Row key={list.id} title={list.title} detail={list.category} onPress={() => router.push({ pathname: "/list/[slug]", params: { slug: list.slug } })} />
          ))}
        </>
      ) : null}
      {me?.achievements?.length ? (
        <>
          <SectionTitle className="mb-item mt-group px-margin">Achievements</SectionTitle>
          <View className="gap-item px-margin">
            {me.achievements.map((a) => (
              <View key={a.id} className="flex-row gap-item rounded-card border border-border bg-card p-inset">
                <SymbolView {...symbolProps("trophy")} size={24} tintColor={c.primary} />
                <View className="flex-1 gap-inline">
                  <Text className="text-[12px] font-semibold uppercase leading-[16px] text-primary">{a.kicker}, {earnedDay.format(new Date(a.earnedAt))}</Text>
                  <Text accessibilityRole="header" className="font-display text-[20px] uppercase leading-[26px] text-foreground">{a.title}</Text>
                  <Text className="text-[15px] leading-[22px] text-muted-foreground">{a.message}</Text>
                </View>
              </View>
            ))}
          </View>
        </>
      ) : null}
      <SettingsRows signedIn />
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        contentInsetAdjustmentBehavior="never"
        {...keyboardScrollProps}
        data={me?.lists ?? []}
        keyExtractor={(list) => list.id}
        renderItem={({ item }) => <ListRow list={item} />}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={me?.username ? <Text className="px-margin text-[15px] leading-[22px] text-muted-foreground">Your lists show up here. They stay private until you share them.</Text> : undefined}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={c.mutedForeground} onRefresh={() => { setRefreshing(true); void refreshMe().finally(() => setRefreshing(false)); }} />}
        contentContainerStyle={pad}
      />
    </KeyboardAvoidingView>
  );
}
