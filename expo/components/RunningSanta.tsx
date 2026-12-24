import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, useWindowDimensions, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { recordSantaHit, startSantaRun } from "@/lib/api.gen";
import { tempo, useReduceMotion } from "@/lib/motion";
import { useSampleData } from "@/lib/sample-data";
import { isSantaSeason } from "@/lib/seasonal";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const SIZE = 132;
const SCALE = SIZE / 400;
const LAP_MS = 9000;
/** How long Santa takes to topple before the winter lists open. */
const FALL_MS = 1100;

function Leg({ back = false, stride }: { back?: boolean; stride: ReturnType<typeof useSharedValue<number>> }) {
  const c = useThemeColors();
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${(back ? -1 : 1) * stride.value * 30}deg` }] }));
  return (
    <Animated.View style={[{ position: "absolute", left: (back ? 196 : 250) * SCALE - 9, top: 290 * SCALE, width: 18, height: 34, alignItems: "center", transformOrigin: "50% 0%" }, swing]}>
      <View style={{ width: 16, height: 18, borderRadius: 8, backgroundColor: back ? c.festiveBerry : c.festiveRed }} />
      <View style={{ width: 18, height: 5, borderRadius: 2.5, marginTop: -2, backgroundColor: c.festiveLight }} />
      <View style={{ width: 24, height: 11, marginLeft: 6, borderRadius: 5, backgroundColor: c.secondary, borderWidth: 1, borderColor: c.mutedForeground }} />
    </Animated.View>
  );
}

/**
 * Santa runs along the bottom of the Lists screen from December 20 to 27. A tap knocks him over and opens the winter
 * game lists; for a signed-in member each hit can earn the next Santa achievement, which the server decides.
 */
export function RunningSanta() {
  const sample = useSampleData();
  const reduce = useReduceMotion();
  const { userId } = useAccount();
  const toast = useToast();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { width } = useWindowDimensions();
  const [hidden, setHidden] = useState(false);
  const [hit, setHit] = useState(false);
  // Santa achievements still to earn; unknown (null) for a visitor without an account, who can always play.
  const [remaining, setRemaining] = useState<number | null>(null);
  const season = !sample && isSantaSeason();
  const x = useSharedValue(-SIZE);
  const stride = useSharedValue(0);
  const fall = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!season || !userId) { setRemaining(null); return; }
    let live = true;
    startSantaRun().then((run) => { if (live) setRemaining(run.remaining); }).catch(() => undefined);
    return () => { live = false; };
  }, [season, userId]);

  const showing = season && !hidden && (hit || remaining !== 0);
  useEffect(() => {
    if (!showing || hit) return;
    if (reduce) {
      x.value = 16;
      stride.value = 0;
      return;
    }
    x.value = -SIZE;
    x.value = withRepeat(withTiming(width, { duration: LAP_MS, easing: Easing.linear }), -1);
    stride.value = withRepeat(withSequence(withTiming(1, { duration: 190, easing: Easing.inOut(Easing.quad) }), withTiming(-1, { duration: 190, easing: Easing.inOut(Easing.quad) })), -1);
    return () => { cancelAnimation(x); cancelAnimation(stride); };
  }, [showing, hit, reduce, width, x, stride]);

  const run = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.abs(stride.value) * -5 + fall.value * 26 }, { rotate: `${fall.value * 82}deg` }],
  }));

  if (!showing) return null;

  const open = () => router.navigate({ pathname: "/search", params: { q: "winter", at: String(Date.now()) } });
  const shoot = () => {
    if (hit) return;
    const saved = userId ? recordSantaHit().then((answer) => answer.earned).catch(() => null) : Promise.resolve(null);
    void saved.then((earned) => {
      toast.show({ message: earned ? `Achievement unlocked: ${earned.title}` : "Got him! Here are the winter game lists.", symbol: "trophy", duration: 6000 });
      // The next lap needs its own started run, and Santa stays away once every achievement is earned.
      if (userId) startSantaRun().then((next) => setRemaining(next.remaining)).catch(() => undefined);
    });
    if (reduce) return open();
    setHit(true);
    cancelAnimation(x);
    cancelAnimation(stride);
    fall.value = withSpring(1, { dampingRatio: 0.8, duration: tempo.screen });
    timer.current = setTimeout(() => {
      open();
      fall.value = 0;
      setHit(false);
    }, FALL_MS);
  };

  const bottom = clearance > 0 ? clearance - 8 : Platform.OS === "ios" ? Math.max(insets.bottom, 83) + 8 : insets.bottom + 8;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom, height: SIZE }}>
      <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: 0, bottom: 0, width: SIZE, height: SIZE }, run]}>
        <Pressable onPress={shoot} accessibilityRole="button" accessibilityLabel="Santa. Tap to knock him over and open the winter game lists" style={{ width: SIZE, height: SIZE }}>
          <Animated.View style={[{ width: SIZE, height: SIZE, overflow: "hidden", transformOrigin: "50% 90%" }, body]}>
            <Leg back stride={stride} />
            <Leg stride={stride} />
            <Image source={require("@/assets/santa.webp")} style={{ position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE * 1.28 }} contentFit="fill" accessible={false} />
          </Animated.View>
        </Pressable>
      </Animated.View>
      {hit ? null : (
        <Pressable onPress={() => setHidden(true)} accessibilityRole="button" accessibilityLabel="Hide Santa" className="active:opacity-60" style={{ position: "absolute", right: 8, bottom: 0, width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
          <SymbolView {...symbolProps("xmark")} size={14} tintColor={c.mutedForeground} />
        </Pressable>
      )}
    </View>
  );
}
