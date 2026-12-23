import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { useAccount } from "@/lib/account";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type Props = { kind: "game" | "list"; id: string; name: string };

/** A heart over a cover or beside a title: favorites the game or list at once. */
export function HeartButton({ kind, id, name }: Props) {
  const c = useThemeColors();
  const { isFavorite, toggleFavorite } = useAccount();
  const on = isFavorite(kind, id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={on ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      onPress={() => toggleFavorite(kind, id, name)}
      className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70"
    >
      <View className="h-[34px] w-[34px] items-center justify-center rounded-full bg-background/80">
        <SymbolView {...symbolProps(on ? "heart.fill" : "heart")} size={18} tintColor={on ? c.accent : c.foreground} />
      </View>
    </Pressable>
  );
}
