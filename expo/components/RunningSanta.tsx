import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, useWindowDimensions, View } from "react-native";
import Animated, { cancelAnimation, type SharedValue, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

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

const PUFF_MS = 670;
// Where each puff starts behind the boots (in the 400-unit drawing), its radius, and how far into the loop it begins.
const PUFFS = [
  { x: 172, y: 348, r: 22, lead: 0 }, { x: 190, y: 354, r: 16, lead: 0.28 }, { x: 160, y: 356, r: 13, lead: 0.55 },
  { x: 180, y: 342, r: 8, lead: 0.13 }, { x: 200, y: 350, r: 7, lead: 0.42 }, { x: 164, y: 346, r: 6, lead: 0.69 },
];

function Puff({ puff, clock }: { puff: (typeof PUFFS)[number]; clock: SharedValue<number> }) {
  const c = useThemeColors();
  const r = puff.r * SCALE;
  const drift = useAnimatedStyle(() => {
    const t = (clock.value + puff.lead) % 1;
    const out = 1 - (1 - t) * (1 - t);
    return {
      opacity: t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85,
      transform: [{ translateX: -120 * SCALE * out }, { translateY: -80 * SCALE * out }, { scale: 0.3 + 1.2 * out }],
    };
  });
  return (
    <Animated.View style={[{ position: "absolute", left: puff.x * SCALE - r, top: puff.y * SCALE - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: c.snowDrift, borderWidth: 1, borderColor: c.snowEdge }, drift]} />
  );
}

/** Snow kicked up behind the boots and the little mound he plows through, as on the website. Stills to the mound alone under Reduce Motion. */
function KickedSnow({ stride, clock, still }: { stride: SharedValue<number>; clock: SharedValue<number>; still: boolean }) {
  const c = useThemeColors();
  // The mound flattens each time a boot lands.
  const mound = useAnimatedStyle(() => {
    const landed = Math.abs(stride.value);
    return { transform: [{ scaleX: 1 + 0.06 * landed }, { scaleY: 1 - 0.16 * landed }] };
  });
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE }}>
      {still ? null : PUFFS.map((puff) => <Puff key={puff.lead} puff={puff} clock={clock} />)}
      <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE * 1.05, transformOrigin: "57.5% 98%" }, mound]}>
        <Svg width={SIZE} height={SIZE * 1.05} viewBox="0 0 400 420">
          <Path d="M112 412 Q136 344 178 350 Q204 328 238 344 Q268 326 298 344 Q332 342 348 410 Q322 424 292 411 Q262 425 230 411 Q198 425 168 411 Q138 423 112 410 Z" fill={c.snowDrift} stroke={c.snowEdge} strokeWidth={2} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </View>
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
  const puffClock = useSharedValue(0);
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
      puffClock.value = 0;
      return;
    }
    x.value = -SIZE;
    x.value = withRepeat(withTiming(width, { duration: LAP_MS, easing: Easing.linear }), -1);
    stride.value = withRepeat(withSequence(withTiming(1, { duration: 190, easing: Easing.inOut(Easing.quad) }), withTiming(-1, { duration: 190, easing: Easing.inOut(Easing.quad) })), -1);
    puffClock.value = 0;
    puffClock.value = withRepeat(withTiming(1, { duration: PUFF_MS, easing: Easing.linear }), -1);
    return () => { cancelAnimation(x); cancelAnimation(stride); cancelAnimation(puffClock); };
  }, [showing, hit, reduce, width, x, stride, puffClock]);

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

  // His boots sink a little into the snow lying on the bottom bar (SnowCap), so he runs on it rather than above it.
  const bottom = clearance > 0 ? clearance - 12 : Platform.OS === "ios" ? Math.max(insets.bottom, 83) + 8 : insets.bottom + 2;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom, height: SIZE }}>
      <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: 0, bottom: 0, width: SIZE, height: SIZE }, run]}>
        <Pressable onPress={shoot} accessibilityRole="button" accessibilityLabel="Santa. Tap to knock him over and open the winter game lists" style={{ width: SIZE, height: SIZE }}>
          <Animated.View style={[{ width: SIZE, height: SIZE, overflow: "hidden", transformOrigin: "50% 90%" }, body]}>
            <Leg back stride={stride} />
            <Leg stride={stride} />
            <Image source={require("@/assets/santa.webp")} style={{ position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE * 1.28 }} contentFit="fill" accessible={false} />
          </Animated.View>
          {/* Once he is hit the kicked-up snow disappears, so only Santa stands out. */}
          {hit ? null : <KickedSnow stride={stride} clock={puffClock} still={reduce} />}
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
