import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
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
    <View className={cn("gap-item overflow-hidden rounded-card border border-festive-green/50 bg-festive-pine p-inset", className)}>
      {/* Candy-cane strip along the top edge. */}
      <View className="-mx-inset -mt-inset flex-row">
        {Array.from({ length: 16 }, (_, i) => (
          <View key={i} className={cn("h-[5px] flex-1", i % 2 ? "bg-foreground" : "bg-festive-red")} />
        ))}
      </View>
      <View className="flex-row items-center gap-item">
        <SymbolView {...symbolProps("gift")} size={28} tintColor={c.festiveGreen} />
        <Text accessibilityRole="header" className="flex-1 font-display text-[22px] uppercase leading-[28px] text-foreground">Your Christmas <Text className="text-festive-red">game wishlist</Text></Text>
      </View>
      <Text className="text-[15px] leading-[22px] text-muted-foreground">
        List the games you are hoping to unwrap, so whoever is doing the shopping knows what to get.
      </Text>
      <Button className="bg-festive-red active:bg-festive-red/90" onPress={start}>{mine ? "Open my wishlist" : userId ? "Start my wishlist" : "Join to start a wishlist"}</Button>
    </View>
  );
}
