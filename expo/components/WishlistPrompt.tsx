import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { useAccount } from "@/lib/account";
import { isWishlist, isWishlistSeason, wishlistTitle } from "@/lib/seasonal";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** The seasonal invitation to start a Christmas game wishlist: an ordinary game list with a set name. */
export function WishlistPrompt({ className }: { className?: string }) {
  const c = useThemeColors();
  const { userId, me } = useAccount();
  if (!isWishlistSeason()) return null;
  const mine = me?.lists.find((list) => isWishlist(list.title));

  const start = () => {
    if (!userId) router.push({ pathname: "/sign-in", params: { mode: "signup" } });
    else if (mine) router.push({ pathname: "/my-list/[id]", params: { id: mine.id } });
    else router.push({ pathname: "/add-to-list", params: { name: wishlistTitle } });
  };

  return (
    <View className={cn("gap-item rounded-card border-2 border-dashed border-festive-icing/60 bg-festive-cocoa p-inset", className)}>
      <View className="flex-row items-center gap-item">
        <SymbolView {...symbolProps("gift")} size={28} tintColor={c.festiveGold} />
        <Text accessibilityRole="header" className="flex-1 font-display text-[22px] uppercase leading-[28px] text-foreground">Your Christmas <Text className="text-festive-red">game wishlist</Text></Text>
      </View>
      <Text className="text-[15px] leading-[22px] text-festive-icing/80">
        Get cozy and list the games you are hoping to unwrap, so whoever is doing the shopping knows what to get.
      </Text>
      <Pressable accessibilityRole="button" onPress={start} className="min-h-[44px] items-center justify-center rounded-full bg-festive-berry px-4 py-3 active:bg-festive-berry/85">
        <Text className="text-[17px] font-semibold leading-[22px] text-festive-icing">{mine ? "Open my wishlist" : userId ? "Start my wishlist" : "Join to start a wishlist"}</Text>
      </Pressable>
    </View>
  );
}
