import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, Text, type TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Comments } from "@/components/Comments";
import { LoadError, Row, ScreenTitle, SectionTitle, Skeleton } from "@/components/Screen";
import { Stars } from "@/components/Stars";
import { UsernameForm } from "@/components/UsernameForm";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { acceptFriend, findMembers, getFriendStream, listFriends, removeFriend, unblockMember, type ListFriendsOutput } from "@/lib/api.gen";
import { shortDate, streamAction, type StreamItem } from "@/lib/friends";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { sampleDataOn, sampleFriends, sampleStream } from "@/lib/sample-data";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Member = ListFriendsOutput["friends"][number];
const nobody: ListFriendsOutput = { requests: [], friends: [], sent: [], blocked: [] };
const openProfile = (username: string) => router.push({ pathname: "/member/[username]", params: { username } });

function StreamCard({ item }: { item: StreamItem }) {
  const c = useThemeColors();
  const icon = item.kind === "list" ? "list.bullet" : item.kind === "rating" ? "star" : item.kind === "favorite" ? "heart" : item.kind === "achievement" ? "trophy" : "sparkles";
  const open = item.kind === "list"
    ? () => router.push({ pathname: "/member-list/[id]", params: { id: item.refId } })
    : item.gameSlug ? () => router.push({ pathname: "/game/[slug]", params: { slug: item.gameSlug ?? "" } }) : undefined;
  return (
    <View className="mx-margin mb-item rounded-card bg-card px-inset pb-inset pt-stack">
      <Pressable accessibilityRole="link" accessibilityLabel={`${item.username} ${streamAction(item.kind)}. Open their profile.`} onPress={() => openProfile(item.username)} className="min-h-[44px] flex-row items-center gap-stack active:opacity-70">
        <SymbolView {...symbolProps(icon)} size={18} tintColor={c.primary} />
        <Text className="flex-1 text-[15px] leading-[20px] text-muted-foreground">
          <Text className="font-semibold text-primary">@{item.username}</Text> {streamAction(item.kind)}, {shortDate(item.at)}
        </Text>
      </Pressable>
      <Pressable accessibilityRole={open ? "link" : "text"} disabled={!open} onPress={open} className="active:opacity-70">
        <Text className="font-display text-[22px] uppercase leading-[28px] text-foreground">{item.title}</Text>
        {item.gameCount !== null ? <Text className="text-[13px] leading-[18px] text-muted-foreground">{item.gameCount} {item.gameCount === 1 ? "game" : "games"}</Text> : null}
      </Pressable>
      {item.kind === "rating" && item.rating ? <View className="mt-stack"><Stars value={item.rating} /></View> : null}
      {item.body ? <Text numberOfLines={4} className="mt-stack text-[15px] leading-[22px] text-muted-foreground">{item.body}</Text> : null}
      {item.kind === "list" ? <Comments target={{ listId: item.refId }} count={item.commentCount} /> : null}
      {item.kind === "rating" ? <Comments target={{ logId: item.refId }} count={item.commentCount} /> : null}
    </View>
  );
}

export default function FriendsScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { ready, userId, me, refreshMe } = useAccount();
  const live = Boolean(userId) && !sampleDataOn();
  const people = useLoad(() => (live ? listFriends() : Promise.resolve(sampleDataOn() ? sampleFriends : nobody)), `friends:${userId}`);
  const stream = useLoad(() => (live ? getFriendStream() : Promise.resolve(sampleDataOn() ? sampleStream : { items: [] })), `stream:${userId}`);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const reloadAll = useCallback(() => Promise.all([people.reload(), stream.reload(), refreshMe()]), [people.reload, stream.reload, refreshMe]);

  // Coming back from a profile shows what changed there: a new request, a removed friend, a block.
  const seen = useRef(false);
  useFocusEffect(useCallback(() => {
    if (!seen.current) { seen.current = true; return; }
    void reloadAll();
  }, [reloadAll]));

  // Finding gamers: type part of a username.
  const field = useRef<TextInputInstance>(null);
  const [text, setText] = useState("");
  const [found, setFound] = useState<Member[] | "failed" | null>(null);
  const term = text.trim();
  useEffect(() => {
    if (term.length < 2) { setFound(null); return; }
    let current = true;
    const wait = setTimeout(() => {
      findMembers({ q: term }).then((page) => { if (current) setFound(page.members); }).catch(() => { if (current) setFound("failed"); });
    }, 250);
    return () => { current = false; clearTimeout(wait); };
  }, [term]);

  const act = (member: Member, run: () => Promise<unknown>, done: string, failed: string) => {
    if (busy) return;
    setBusy(member.userId);
    run().then(() => { toast.show({ message: done }); return reloadAll(); }).catch(() => toast.show({ message: failed })).finally(() => setBusy(null));
  };

  if (ready && !userId) {
    return (
      <View className="flex-1 gap-item bg-background px-margin pt-inset">
        <ScreenTitle>Friends</ScreenTitle>
        <Text className="text-[17px] leading-[24px] text-muted-foreground">Sign in to add friends and see the game lists and ratings they share.</Text>
        <Button onPress={() => router.push("/sign-in")}>Sign in</Button>
      </View>
    );
  }

  const data = people.data;
  const chevron = <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={c.mutedForeground} />;
  const small = "min-h-[44px] min-w-[64px] items-center justify-center rounded-control px-item";
  const needsName = me !== null && !me.username;

  const header = (
    <View>
      <View className="px-margin pt-stack">
        <ScreenTitle>Friends</ScreenTitle>
      </View>
      {needsName ? (
        <View className="px-margin pt-item">
          <UsernameForm why="Choose a gamer username so friends can find you." />
        </View>
      ) : (
        <>
          {data?.requests.length ? (
            <>
              <SectionTitle className="mt-group px-margin">Friend requests</SectionTitle>
              {data.requests.map((member) => (
                <View key={member.userId} className="min-h-[52px] flex-row items-center gap-stack pl-margin pr-inset">
                  <Pressable accessibilityRole="link" onPress={() => openProfile(member.username)} className="min-h-[44px] flex-1 justify-center active:opacity-70">
                    <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px] text-foreground">@{member.username}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Accept ${member.username}`} disabled={busy !== null} onPress={() => act(member, () => acceptFriend({ userId: member.userId }), `You and ${member.username} are friends now`, "The request could not be accepted")} className={`${small} bg-primary active:bg-primary/90`}>
                    <Text className="text-[15px] font-semibold text-primary-foreground">{busy === member.userId ? "…" : "Accept"}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Decline ${member.username}`} disabled={busy !== null} onPress={() => act(member, () => removeFriend({ userId: member.userId }), "Request declined", "The request could not be declined")} className={`${small} active:bg-secondary`}>
                    <Text className="text-[15px] text-muted-foreground">Decline</Text>
                  </Pressable>
                </View>
              ))}
            </>
          ) : null}
          <View className="gap-stack px-margin pt-group">
            <Input ref={field} value={text} onChangeText={setText} placeholder="Find a gamer by username" accessibilityLabel="Find a gamer by username" autoCapitalize="none" autoCorrect={false} returnKeyType="search" maxLength={24} />
            {term.length >= 2 ? (
              <View className="rounded-control bg-secondary">
                {found === null ? <Text className="p-item text-[15px] leading-[22px] text-muted-foreground">Searching…</Text>
                  : found === "failed" ? <Text accessibilityRole="alert" className="p-item text-[15px] leading-[22px] text-destructive">Gamers could not be searched. Please try again.</Text>
                  : found.length === 0 ? <Text className="p-item text-[15px] leading-[22px] text-muted-foreground">No gamer with that username.</Text>
                  : found.map((member) => (
                    <Pressable key={member.userId} accessibilityRole="link" onPress={() => openProfile(member.username)} className="min-h-[52px] flex-row items-center gap-item px-item active:opacity-70">
                      <Text numberOfLines={1} className="flex-1 text-[17px] leading-[22px] text-foreground">@{member.username}</Text>
                      {chevron}
                    </Pressable>
                  ))}
              </View>
            ) : null}
          </View>
          <SectionTitle className="mb-item mt-group px-margin">Latest from friends</SectionTitle>
          {stream.error && !stream.data ? <LoadError what="Your friends' updates" error={stream.error} onRetry={() => void stream.reload()} /> : null}
          {!stream.data && !stream.error ? (
            <View className="gap-item px-margin">
              <Skeleton style={{ height: 120 }} />
              <Skeleton style={{ height: 120 }} />
            </View>
          ) : null}
        </>
      )}
    </View>
  );

  const footer = needsName ? undefined : (
    <View>
      {stream.data ? <Text className="px-margin pt-stack text-[13px] leading-[18px] text-muted-foreground">Only what your friends chose to share appears here. Private lists and ratings stay private.</Text> : null}
      <SectionTitle className="mt-group px-margin">{data?.friends.length ? `My friends (${data.friends.length})` : "My friends"}</SectionTitle>
      {people.error && !data ? <LoadError what="Your friends" error={people.error} onRetry={() => void people.reload()} />
        : !data ? <View className="px-margin pt-item"><Skeleton style={{ height: 52 }} /></View>
        : data.friends.length === 0 ? <Text className="px-margin pt-stack text-[15px] leading-[22px] text-muted-foreground">No friends yet.</Text>
        : data.friends.map((member) => <Row key={member.userId} title={`@${member.username}`} trailing={chevron} onPress={() => openProfile(member.username)} />)}
      {data?.sent.length ? (
        <>
          <SectionTitle className="mt-group px-margin">Requests you sent</SectionTitle>
          {data.sent.map((member) => (
            <View key={member.userId} className="min-h-[52px] flex-row items-center gap-stack pl-margin pr-inset">
              <Pressable accessibilityRole="link" onPress={() => openProfile(member.username)} className="min-h-[44px] flex-1 justify-center active:opacity-70">
                <Text numberOfLines={1} className="text-[17px] leading-[22px] text-foreground">@{member.username}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Cancel the request to ${member.username}`} disabled={busy !== null} onPress={() => act(member, () => removeFriend({ userId: member.userId }), "Request canceled", "The request could not be canceled")} className={`${small} active:bg-secondary`}>
                <Text className="text-[15px] text-muted-foreground">Cancel</Text>
              </Pressable>
            </View>
          ))}
        </>
      ) : null}
      {data?.blocked.length ? (
        <>
          <SectionTitle className="mt-group px-margin">Blocked gamers</SectionTitle>
          {data.blocked.map((member) => (
            <View key={member.userId} className="min-h-[52px] flex-row items-center gap-stack pl-margin pr-inset">
              <Text numberOfLines={1} className="flex-1 text-[17px] leading-[22px] text-foreground">@{member.username}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Unblock ${member.username}`} disabled={busy !== null} onPress={() => act(member, () => unblockMember({ userId: member.userId }), `${member.username} unblocked`, `${member.username} could not be unblocked`)} className={`${small} active:bg-secondary`}>
                <Text className="text-[15px] text-muted-foreground">Unblock</Text>
              </Pressable>
            </View>
          ))}
        </>
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        {...keyboardScrollProps}
        className="flex-1 bg-background"
        data={needsName ? [] : stream.data?.items ?? []}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => <StreamCard item={item} />}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={stream.data && !needsName ? (
          <View className="items-start gap-item px-margin">
            <Text className="text-[15px] leading-[22px] text-muted-foreground">
              {data?.friends.length ? "When your friends share a list, a rating or a favorite, it shows up here." : "Find a gamer by username and send a request. Their shared lists and ratings appear here once they accept."}
            </Text>
            <Button variant="tinted" onPress={() => field.current?.focus()}>Find a gamer</Button>
          </View>
        ) : undefined}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={c.mutedForeground} onRefresh={() => { setRefreshing(true); void reloadAll().finally(() => setRefreshing(false)); }} />}
        contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + space.group }}
      />
    </KeyboardAvoidingView>
  );
}
