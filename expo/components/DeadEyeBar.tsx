import { useEffect } from "react";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { DEAD_EYE_MS, DEAD_EYE_OPACITY, useDeadEye } from "@/lib/dead-eye";
import { useThemeColors } from "@/lib/theme";

/** The part of Dead Eye's orange that lies over the bottom bar, below Santa's feet; the Lists screen draws the rest behind him. */
export function DeadEyeBar() {
  const c = useThemeColors();
  const { on, height } = useDeadEye();
  const shown = useSharedValue(0);
  useEffect(() => { shown.value = withTiming(on ? DEAD_EYE_OPACITY : 0, { duration: DEAD_EYE_MS, easing: Easing.out(Easing.cubic) }); }, [on, shown]);
  const haze = useAnimatedStyle(() => ({ opacity: shown.value }));
  return <Animated.View pointerEvents="none" accessible={false} style={[{ position: "absolute", left: 0, right: 0, bottom: 0, height, backgroundColor: c.deadEye }, haze]} />;
}
