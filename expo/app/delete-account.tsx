import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenTitle } from "@/components/Screen";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { leave } from "@/lib/leave";
import { ApiError, deleteMyAccount } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { signOut } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

export default function DeleteAccountScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { email } = useAccount();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const erase = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await deleteMyAccount();
      await signOut();
      toast.show({ message: "Your account was deleted" });
      router.replace("/me");
    } catch (error) {
      setProblem(error instanceof ApiError && error.status === 409 ? "Editorial team accounts are removed by a team manager. Ask yours to remove your access first." : "Your account could not be deleted. Please try again.");
      setBusy(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: insets.bottom + space.group, gap: space.item }}>
      <ScreenTitle>Delete account</ScreenTitle>
      <Text className="text-[17px] leading-[24px] text-foreground">
        This deletes your gameode account{email ? ` (${email})` : ""} here and on gameode.net: your profile and picture, favorites, game lists, ratings, achievements and any linked Steam details.
      </Text>
      <Text className="text-[17px] leading-[24px] text-muted-foreground">It cannot be undone.</Text>
      {problem ? <Text accessibilityRole="alert" className="text-[15px] leading-[22px] text-destructive">{problem}</Text> : null}
      {confirming ? (
        <View className="flex-row gap-stack">
          <Pressable accessibilityRole="button" disabled={busy} onPress={erase} className="min-h-[44px] items-center justify-center rounded-control bg-destructive px-inset active:opacity-80">
            <Text className="text-[15px] font-semibold text-destructive-foreground">{busy ? "Deleting…" : "Yes, delete everything"}</Text>
          </Pressable>
          <Button variant="tinted" disabled={busy} onPress={() => leave()}>Keep my account</Button>
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setConfirming(true)} className="min-h-[44px] items-center justify-center self-start rounded-control bg-secondary px-inset active:opacity-80">
          <Text className="text-[15px] font-semibold text-destructive">Delete my account</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}
