import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAccount } from "@/lib/account";
import { ApiError, saveMyProfile } from "@/lib/api.gen";

/** Picking a gamer username: game lists belong to a profile, so this comes before the first list. */
export function UsernameForm({ why = "Choose a gamer username to start making your own game lists." }: { why?: string }) {
  const { refreshMe } = useAccount();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const clean = name.trim().toLowerCase();
  const save = async () => {
    if (!/^[a-z0-9_]{3,24}$/.test(clean)) {
      setProblem("Use 3 to 24 letters, numbers or underscores.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await saveMyProfile({ username: clean });
      await refreshMe();
    } catch (error) {
      setProblem(error instanceof ApiError && error.status === 409 ? "That username is taken. Try another." : "Your username could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <View className="gap-item">
      <Text className="text-[17px] leading-[24px] text-foreground">{why}</Text>
      <Input
        value={name}
        onChangeText={setName}
        placeholder="Gamer username"
        accessibilityLabel="Gamer username"
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="username"
        returnKeyType="done"
        onSubmitEditing={save}
        maxLength={24}
      />
      {problem ? <Text accessibilityRole="alert" className="text-[15px] leading-[20px] text-destructive">{problem}</Text> : null}
      <Button onPress={save} disabled={busy}>
        {busy ? "Saving…" : "Save username"}
      </Button>
    </View>
  );
}
