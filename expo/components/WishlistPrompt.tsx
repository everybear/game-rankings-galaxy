import { router } from "expo-router";
import { useState } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { createMyList } from "@/lib/api.gen";
import { isWishlist, isWishlistSeason, wishlistTitle } from "@/lib/seasonal";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const BULB = 9;

/** A string of Christmas lights wrapped around the card: the thick green border is the wire, the bulbs sit on it. */
export function Lights({ sides = 3 }: { sides?: number }) {
  const c = useThemeColors();
  const colors = [c.festiveRed, c.festiveLight, c.festiveLeaf];
  const bulbs = (count: number, shift: number) =>
    Array.from({ length: count }, (_, i) => <View key={i} style={{ width: BULB, height: BULB, borderRadius: BULB / 2, backgroundColor: colors[(i + shift) % colors.length] }} />);
  // Centered on the 3px border: half a bulb plus half the border outside the card's inner edge.
  const out = -(BULB / 2 + 1.5);
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <View style={{ position: "absolute", top: out, left: 14, right: 14, flexDirection: "row", justifyContent: "space-between" }}>{bulbs(9, 0)}</View>
      <View style={{ position: "absolute", bottom: out, left: 14, right: 14, flexDirection: "row", justifyContent: "space-between" }}>{bulbs(9, 1)}</View>
      <View style={{ position: "absolute", left: out, top: 22, bottom: 22, justifyContent: "space-between" }}>{bulbs(sides, 2)}</View>
      <View style={{ position: "absolute", right: out, top: 22, bottom: 22, justifyContent: "space-between" }}>{bulbs(sides, 1)}</View>
    </View>
  );
}

/** The seasonal invitation to start a Christmas game wishlist, small and warm: cranberry ground, green gift and button. The wishlist is an ordinary game list with a set name. */
export function WishlistPrompt({ className }: { className?: string }) {
  const toast = useToast();
  const c = useThemeColors();
  const { userId, me, refreshMe } = useAccount();
  const [busy, setBusy] = useState(false);
  if (!isWishlistSeason()) return null;
  const mine = me?.lists.find((list) => isWishlist(list.title));

  const start = () => {
    if (busy) return;
    if (!userId) router.push({ pathname: "/sign-in", params: { mode: "signup" } });
    else if (mine) router.push({ pathname: "/my-list/[id]", params: { id: mine.id } });
    // Lists belong to a profile, so someone without a username picks one on the way.
    else if (!me?.username) router.push({ pathname: "/add-to-list", params: { name: wishlistTitle } });
    else {
      // One tap: the wishlist already has its name, so it opens ready for the first game.
      setBusy(true);
      createMyList({ title: wishlistTitle })
        .then(async (list) => {
          await refreshMe();
          router.push({ pathname: "/my-list/[id]", params: { id: list.id } });
        })
        .catch(() => toast.show({ message: "Your wishlist could not be started. Please try again." }))
        .finally(() => setBusy(false));
    }
  };

  const wished = mine?.gameCount ?? 0;
  return (
    <View className={cn("gap-stack rounded-card border-[3px] border-festive-green bg-festive-ground p-item", className)}>
      <Lights />
      <View className="flex-row items-center gap-stack">
        <SymbolView {...symbolProps("gift")} size={22} tintColor={c.festiveLeaf} />
        <Text accessibilityRole="header" className="flex-1 font-display text-[20px] uppercase leading-[26px] text-foreground">Christmas game <Text className="text-festive-red">wishlist</Text></Text>
      </View>
      <Text className="text-[15px] leading-[20px] text-foreground/75">
        {wished > 0 ? `${wished} ${wished === 1 ? "game" : "games"} on it so far. Add more, or send it to whoever is shopping.` : "List the games you are hoping to unwrap this year."}
      </Text>
      {/* Its own button: the shared one is the bright site green with dark lettering, which clashes on the cranberry ground. */}
      <Pressable accessibilityRole="button" disabled={busy} onPress={start} className="min-h-[44px] items-center justify-center self-start rounded-control bg-festive-green px-inset py-stack active:bg-festive-green/85">
        <Text className="text-[16px] font-semibold leading-[22px] text-foreground">{busy ? "Starting…" : mine ? "Open my wishlist" : userId ? "Start my wishlist" : "Join to start a wishlist"}</Text>
      </Pressable>
    </View>
  );
}
