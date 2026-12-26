import { Link, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Art, TALL } from "@/components/Art";
import { Comments } from "@/components/Comments";
import { LoadError, ScreenTitle, SectionTitle, Skeleton } from "@/components/Screen";
import { Stars } from "@/components/Stars";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ApiError, acceptFriend, blockMember, getMember, removeFriend, requestFriend, unblockMember, type GetMemberOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { leave } from "@/lib/leave";
import { keyboardScrollProps } from "@/lib/motion";
import { radius, space } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Item =
  | { type: "title"; key: string; text: string }
  | { type: "note"; key: string; text: string }
  | { type: "list"; key: string; list: GetMemberOutput["lists"][number] }
  | { type: "rating"; key: string; rating: GetMemberOutput["ratings"][number] };

/** Another gamer's shared profile: add or remove them as a friend, block them, and read what they share. */
export default function MemberScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const member = useLoad(() => getMember({ username }), `member:${username}`);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"unfriend" | "block" | null>(null);
  const who = member.data;

  const run = (work: () => Promise<unknown>, done: string, failed: string) => {
    if (busy) return;
    setBusy(true);
    setConfirm(null);
    work().then(() => { toast.show({ message: done }); return member.reload(); })
      .catch((error: unknown) => toast.show({ message: error instanceof ApiError && error.status === 409 ? "Choose a gamer username on the Me tab first" : failed }))
      .finally(() => setBusy(false));
  };
  const block = () => {
    if (!who || busy) return;
    setBusy(true);
    blockMember({ userId: who.userId })
      .then(() => {
        toast.show({
          message: `${who.username} blocked`,
          action: { label: "Undo", onPress: () => { unblockMember({ userId: who.userId }).then(() => toast.show({ message: `${who.username} unblocked` })).catch(() => toast.show({ message: `${who.username} could not be unblocked` })); } },
        });
        leave();
      })
      .catch((error: unknown) => { setBusy(false); toast.show({ message: error instanceof ApiError && error.status === 409 ? "Choose a gamer username on the Me tab first" : `${who.username} could not be blocked` }); });
  };

  if (!who) {
    if (member.error) {
      const gone = member.error instanceof ApiError && member.error.status === 404;
      return (
        <View className="flex-1 bg-background">
          {gone ? <Text className="px-margin py-group text-[17px] leading-[24px] text-foreground">This gamer's profile is not available.</Text> : <LoadError what="This profile" error={member.error} onRetry={() => void member.reload()} />}
        </View>
      );
    }
    return (
      <View className="flex-1 gap-item bg-background px-margin pt-inset">
        <Skeleton style={{ height: 42, width: "60%" }} />
        <Skeleton style={{ height: 44 }} />
        {[0, 1].map((i) => <Skeleton key={i} style={{ height: 64 }} />)}
      </View>
    );
  }

  const name = who.username;
  const header = (
    <View className="gap-item px-margin">
      <ScreenTitle>{name}</ScreenTitle>
      {who.bio ? <Text className="text-[17px] leading-[24px] text-foreground">{who.bio}</Text> : null}
      {who.isMe ? (
        <Text className="text-[15px] leading-[22px] text-muted-foreground">This is what other gamers see of your profile.</Text>
      ) : (
        <>
          {who.friendState === "none" ? <Button disabled={busy} onPress={() => run(() => requestFriend({ userId: who.userId }), "Friend request sent", "The friend request could not be sent")}>{busy ? "Sending…" : "Add friend"}</Button> : null}
          {who.friendState === "sent" ? (
            <>
              <Text className="text-[15px] leading-[22px] text-muted-foreground">Friend request sent. You will be friends once {name} accepts.</Text>
              <Button variant="tinted" disabled={busy} onPress={() => run(() => removeFriend({ userId: who.userId }), "Request canceled", "The request could not be canceled")}>Cancel request</Button>
            </>
          ) : null}
          {who.friendState === "received" ? (
            <>
              <Text className="text-[15px] leading-[22px] text-foreground">{name} wants to be friends.</Text>
              <Button disabled={busy} onPress={() => run(() => acceptFriend({ userId: who.userId }), `You and ${name} are friends now`, "The request could not be accepted")}>Accept friend request</Button>
              <Button variant="tinted" disabled={busy} onPress={() => run(() => removeFriend({ userId: who.userId }), "Request declined", "The request could not be declined")}>Decline</Button>
            </>
          ) : null}
          {who.friendState === "friends" ? (
            confirm === "unfriend" ? (
              <>
                <Text className="text-[15px] leading-[22px] text-foreground">Remove {name} from your friends? Their updates leave your stream.</Text>
                <View className="flex-row gap-stack">
                  <Button variant="tinted" disabled={busy} onPress={() => run(() => removeFriend({ userId: who.userId }), `${name} removed from your friends`, `${name} could not be removed`)}>Remove friend</Button>
                  <Button variant="ghost" onPress={() => setConfirm(null)}>Keep</Button>
                </View>
              </>
            ) : (
              <>
                <Text className="text-[15px] font-semibold leading-[22px] text-primary">You are friends</Text>
                <Button variant="tinted" onPress={() => setConfirm("unfriend")}>Remove friend</Button>
              </>
            )
          ) : null}
        </>
      )}
    </View>
  );

  const items: Item[] = [
    { type: "title", key: "lists", text: "Game lists" },
    ...(who.lists.length ? who.lists.map((list) => ({ type: "list" as const, key: `list:${list.id}`, list })) : [{ type: "note" as const, key: "no-lists", text: `${name} has not shared a game list yet.` }]),
    ...(who.ratings.length ? [{ type: "title" as const, key: "ratings", text: "Ratings" }, ...who.ratings.map((rating) => ({ type: "rating" as const, key: `rating:${rating.id}`, rating }))] : []),
  ];

  const footer = who.isMe ? undefined : (
    <View className="mt-group items-start gap-item px-margin">
      {confirm === "block" ? (
        <>
          <Text className="text-[15px] leading-[22px] text-foreground">Block {name}? You will no longer see their profile, lists, ratings or comments, and they will not see yours. Any friendship ends.</Text>
          <View className="flex-row gap-stack">
            <Pressable accessibilityRole="button" disabled={busy} onPress={block} className="min-h-[44px] items-center justify-center rounded-control bg-destructive px-inset active:opacity-80">
              <Text className="text-[15px] font-semibold text-destructive-foreground">{busy ? "Blocking…" : "Block"}</Text>
            </Pressable>
            <Button variant="tinted" disabled={busy} onPress={() => setConfirm(null)}>Keep</Button>
          </View>
        </>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setConfirm("block")} className="min-h-[44px] justify-center active:opacity-70">
          <Text className="text-[17px] text-destructive">Block {name}</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        {...keyboardScrollProps}
        className="flex-1 bg-background"
        data={items}
        keyExtractor={(item) => item.key}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        renderItem={({ item }) => {
          if (item.type === "title") return <SectionTitle className="mb-stack mt-group px-margin">{item.text}</SectionTitle>;
          if (item.type === "note") return <Text className="px-margin text-[15px] leading-[22px] text-muted-foreground">{item.text}</Text>;
          if (item.type === "list") {
            const list = item.list;
            return (
              <Link href={{ pathname: "/member-list/[id]", params: { id: list.id } }} asChild>
                <Pressable className="min-h-[72px] flex-row items-center gap-item px-margin py-stack active:bg-secondary">
                  <View className="flex-row gap-inline">
                    {[0, 1, 2].map((i) => <Art key={i} uri={list.covers[i] ?? null} ratio={TALL} radius={radius.control / 2} style={{ width: 36 }} />)}
                  </View>
                  <View className="flex-1">
                    <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px] text-foreground">{list.title}</Text>
                    <Text className="text-[13px] leading-[18px] text-muted-foreground">{list.gameCount} {list.gameCount === 1 ? "game" : "games"}</Text>
                  </View>
                </Pressable>
              </Link>
            );
          }
          const rating = item.rating;
          return (
            <View className="mx-margin mb-item rounded-card bg-card p-inset">
              <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: "/game/[slug]", params: { slug: rating.gameSlug } })} className="min-h-[44px] justify-center active:opacity-70">
                <Text className="font-display text-[22px] uppercase leading-[28px] text-foreground">{rating.gameTitle}</Text>
              </Pressable>
              <Stars value={rating.rating} />
              {rating.review ? <Text className="mt-stack text-[15px] leading-[22px] text-muted-foreground">{rating.review}</Text> : null}
              <Comments target={{ logId: rating.id }} />
            </View>
          );
        }}
        contentContainerStyle={{ ...readable, paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
      />
    </KeyboardAvoidingView>
  );
}
