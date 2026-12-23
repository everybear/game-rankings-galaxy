import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { closeSuggestionNotice } from "@/lib/api.gen";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Tells the member that an editor approved a game they suggested. Each notice stays until they close it. */
export function SuggestionNotices({ className }: { className?: string }) {
  const c = useThemeColors();
  const toast = useToast();
  const { me, refreshMe } = useAccount();
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  // A site published before notices existed sends no such field.
  const notices = (me?.suggestionNotices ?? []).filter((notice) => !closed.has(notice.id));
  if (!notices.length) return null;

  const close = (id: string) => {
    setClosed((before) => new Set(before).add(id));
    closeSuggestionNotice({ id })
      .then(() => refreshMe())
      .catch(() => {
        setClosed((before) => { const after = new Set(before); after.delete(id); return after; });
        toast.show({ message: "The notice could not be closed. Please try again." });
      });
  };

  return (
    <View className={cn("gap-item", className)}>
      {notices.map((notice) => (
        <View key={notice.id} className="gap-item rounded-card border border-primary/40 bg-card p-inset">
          <View className="flex-row items-center gap-item">
            <SymbolView {...symbolProps("party.popper")} size={28} tintColor={c.primary} />
            <Text accessibilityRole="header" className="flex-1 font-display text-[22px] uppercase leading-[28px] text-foreground">Your suggestion made the list</Text>
          </View>
          <Text className="text-[15px] leading-[22px] text-muted-foreground">
            An editor added <Text className="font-semibold text-foreground">{notice.gameTitle}</Text> to {notice.listTitle}. It earned you a new achievement on your Me screen.
          </Text>
          <View className="flex-row flex-wrap gap-item">
            <Button onPress={() => router.push({ pathname: "/list/[slug]", params: { slug: notice.listSlug } })}>See the list</Button>
            <Button variant="tinted" accessibilityLabel={`Close the notice about ${notice.gameTitle}`} onPress={() => close(notice.id)}>Got it</Button>
          </View>
        </View>
      ))}
    </View>
  );
}
