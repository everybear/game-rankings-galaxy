import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadError, Row, ScreenTitle, SectionTitle, Skeleton } from "@/components/Screen";
import { UsernameForm } from "@/components/UsernameForm";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { leave } from "@/lib/leave";
import { createMyList, updateMyList } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { space } from "@/lib/theme";
import type { MyList } from "@/lib/types";

/** Starts a game list, or puts one game on a list: opened from Me and from a game's page. */
export default function AddToListScreen() {
  const { gameId, title, name: startName } = useLocalSearchParams<{ gameId?: string; title?: string; name?: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { me, meFailed, refreshMe } = useAccount();
  const [name, setName] = useState(typeof startName === "string" ? startName.slice(0, 120) : "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const game = title ?? "The game";

  const create = async () => {
    const clean = name.trim();
    if (!clean) {
      setProblem("Give your list a name.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const list = await createMyList(gameId ? { title: clean, gameId } : { title: clean });
      await refreshMe();
      success();
      toast.show({ message: gameId ? `${game} added to ${list.title}` : `${list.title} created` });
      router.replace({ pathname: "/my-list/[id]", params: { id: list.id } });
    } catch {
      setProblem("Your list could not be saved. Please try again.");
      setBusy(false);
    }
  };

  const add = (list: MyList) => {
    if (!gameId || busy) return;
    setBusy(true);
    updateMyList({ id: list.id, addGameId: gameId })
      .then(async (saved) => {
        await refreshMe();
        if (!saved.added) {
          toast.show({ message: `${game} is already on ${list.title}` });
        } else {
          success();
          toast.show({
            message: `${game} added to ${list.title}`,
            action: { label: "Undo", onPress: () => { updateMyList({ id: list.id, removeGameId: gameId }).then(() => refreshMe()).catch(() => toast.show({ message: `${game} could not be taken off ${list.title}` })); } },
          });
        }
        leave();
      })
      .catch(() => { setBusy(false); toast.show({ message: `${game} could not be added` }); });
  };

  const header = (
    <View className="gap-item px-margin">
      <ScreenTitle>{gameId ? "Add to a list" : "New game list"}</ScreenTitle>
      {gameId && title ? <Text className="text-[17px] leading-[24px] text-muted-foreground">{title}</Text> : null}
      {!me ? (
        meFailed ? <LoadError what="Your lists" onRetry={() => void refreshMe()} /> : <Skeleton style={{ height: 56 }} />
      ) : !me.username ? (
        <UsernameForm />
      ) : (
        <>
          <Input value={name} onChangeText={setName} placeholder="Name of a new list" accessibilityLabel="Name of a new list" maxLength={120} returnKeyType="done" onSubmitEditing={create} autoFocus={!gameId} />
          {problem ? <Text accessibilityRole="alert" className="text-[15px] leading-[20px] text-destructive">{problem}</Text> : null}
          <Button onPress={create} disabled={busy}>{gameId ? "Create list with this game" : "Create list"}</Button>
          {gameId && me.lists.length ? <SectionTitle className="mt-inset">Your lists</SectionTitle> : null}
        </>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        {...keyboardScrollProps}
        data={gameId && me?.username ? me.lists : []}
        keyExtractor={(list) => list.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => <Row title={item.title} detail={`${item.gameCount} ${item.gameCount === 1 ? "game" : "games"}`} onPress={() => add(item)} />}
        contentContainerStyle={{ ...readable, paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
      />
    </KeyboardAvoidingView>
  );
}
