import { View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { useSampleData } from "@/lib/sample-data";
import { isChristmasHatSeason } from "@/lib/seasonal";
import { useThemeColors } from "@/lib/theme";

/** A small Santa hat tipped onto the first letter of a screen title, all of December. Decoration only. */
export function SantaHat({ size = 30 }: { size?: number }) {
  const c = useThemeColors();
  const sample = useSampleData();
  if (sample || !isChristmasHatSeason()) return null;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={{ position: "absolute", left: -9, top: -11, transform: [{ rotate: "-20deg" }] }}>
      <Svg width={size} height={(size * 40) / 48} viewBox="0 0 48 40">
        <Path d="M8 30 Q12 6 32 5 Q43 6 44 18 Q38 11 31 13 Q36 21 38 30 Z" fill={c.festiveBerry} />
        <Path d="M12 28 Q15 11 30 8" stroke={c.festiveRed} strokeWidth={3} strokeLinecap="round" fill="none" />
        <Rect x={3} y={26} width={39} height={10} rx={5} fill={c.festiveLight} />
        <Circle cx={43.5} cy={19} r={4.5} fill={c.festiveLight} />
      </Svg>
    </View>
  );
}
