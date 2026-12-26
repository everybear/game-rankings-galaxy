import { useEffect } from "react";
import { type ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { DEAD_EYE_MS, DEAD_EYE_WASH, useDeadEye } from "@/lib/dead-eye";
import { useThemeColors } from "@/lib/theme";

/**
 * Dead Eye's look, as on the website: everything underneath turns to shades of one hot orange (its own light and dark
 * kept), under a thin deep-orange wash. The two layers must lie directly beside the content they color, not inside a
 * wrapper of their own, or the first has nothing to recolor.
 */
export function DeadEyeHaze({ on, style, testID }: { on: boolean; style: ViewStyle; testID?: string }) {
  const c = useThemeColors();
  const shown = useSharedValue(0);
  useEffect(() => { shown.value = withTiming(on ? 1 : 0, { duration: DEAD_EYE_MS, easing: Easing.out(Easing.cubic) }); }, [on, shown]);
  const tone = useAnimatedStyle(() => ({ opacity: shown.value }));
  const wash = useAnimatedStyle(() => ({ opacity: shown.value * DEAD_EYE_WASH }));
  return (
    <>
      <Animated.View pointerEvents="none" accessible={false} testID={testID} style={[{ position: "absolute" }, style, { backgroundColor: c.deadEye, mixBlendMode: "color" }, tone]} />
      <Animated.View pointerEvents="none" accessible={false} style={[{ position: "absolute" }, style, { backgroundColor: c.deadEyeDeep }, wash]} />
    </>
  );
}

/** The part of Dead Eye that lies over the bottom bar, below Santa's feet; the Lists screen draws the rest behind him. */
export function DeadEyeBar() {
  const { on, height } = useDeadEye();
  return <DeadEyeHaze on={on} style={{ left: 0, right: 0, bottom: 0, height }} />;
}
