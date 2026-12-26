import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useFrameCallback, useSharedValue, type SharedValue } from "react-native-reanimated";
import Svg, { G, Line, Path } from "react-native-svg";

import { rand } from "@/components/ui/scene";
import { useDeadEye } from "@/lib/dead-eye";
import { useReduceMotion } from "@/lib/motion";
import { useSampleData } from "@/lib/sample-data";
import { isSnowSeason } from "@/lib/seasonal";
import { useThemeColors } from "@/lib/theme";

const FLAKES = 16;
const ANGLES = [0, 60, 120, 180, 240, 300];

function Flake({ index, clock, width, height, color }: { index: number; clock: SharedValue<number>; width: number; height: number; color: string }) {
  // The bigger a flake is, the fainter and slower it falls.
  const step = index % 4;
  const size = 12 + step * 5;
  const seconds = 26 + step * 5 + rand(index, 1) * 6;
  const left = rand(index, 2) * (width - size);
  const start = rand(index, 3);
  const drift = (index % 2 === 0 ? 1 : -1) * (10 + rand(index, 4) * 14);
  const style = useAnimatedStyle(() => {
    const along = (clock.value / seconds + start) % 1;
    const sway = Math.sin(clock.value / (3 + step) + index);
    return { transform: [{ translateX: sway * drift }, { translateY: along * (height + size * 2) - size }, { rotate: `${sway * 14}deg` }] };
  });
  return (
    <Animated.View style={[{ position: "absolute", top: 0, left, width: size, height: size, opacity: 0.42 - step * 0.07 }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round">
        {ANGLES.map((angle) => (
          <G key={angle} rotation={angle} origin="12, 12">
            <Line x1={12} y1={12} x2={12} y2={2} />
            <Path d="M9.6 5.2L12 7.4L14.4 5.2" />
          </G>
        ))}
      </Svg>
    </Animated.View>
  );
}

function Falling() {
  const c = useThemeColors();
  const { width, height } = useWindowDimensions();
  // The flakes fall above Dead Eye, so they take its orange themselves, as on the website.
  const { on: deadEye } = useDeadEye();
  const clock = useSharedValue(0);
  useFrameCallback((frame) => {
    "worklet";
    clock.value += Math.min(frame.timeSincePreviousFrame ?? 16, 50) / 1000;
  });
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
      {Array.from({ length: FLAKES }, (_, i) => (
        <Flake key={i} index={i} clock={clock} width={width} height={height} color={deadEye ? c.deadEye : c.foreground} />
      ))}
    </View>
  );
}

/** Light snow over the whole app in the winter months. Decoration only: it takes no touches, and stays away under Reduce Motion and in store screenshots. */
export function Snow() {
  const reduce = useReduceMotion();
  const sample = useSampleData();
  if (reduce || sample || !isSnowSeason()) return null;
  return <Falling />;
}
