import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** A rating someone else gave, shown as five stars; read out as "4 out of 5 stars". */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const c = useThemeColors();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${value} out of 5 stars`} className="flex-row gap-[2px]">
      {[1, 2, 3, 4, 5].map((n) => (
        <SymbolView key={n} {...symbolProps(n <= value ? "star.fill" : "star")} size={size} tintColor={n <= value ? c.primary : c.mutedForeground} style={{ width: size, height: size }} />
      ))}
    </View>
  );
}
