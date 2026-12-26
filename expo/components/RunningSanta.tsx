import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { type GestureResponderEvent, Platform, Pressable, useWindowDimensions, View } from "react-native";
import Animated, { type SharedValue, Easing, useAnimatedStyle, useFrameCallback, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { recordSantaHit, startSantaRun } from "@/lib/api.gen";
import { DEAD_EYE_MS, DEAD_EYE_OPACITY, setDeadEye } from "@/lib/dead-eye";
import { tick } from "@/lib/haptics";
import { tempo, useReduceMotion } from "@/lib/motion";
import { useSampleData } from "@/lib/sample-data";
import { isSantaSeason } from "@/lib/seasonal";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const SIZE = 132;
const SCALE = SIZE / 400;
const LAP_MS = 9000;
const STEP_MS = 380;
/** While a finger rests on Santa he keeps running, at this fraction of his normal speed; the same as on the website. */
const AIM_SPEED = 0.25;
/** Sliding the finger this far from where it landed calls the shot off. */
const AIM_SLACK = 24;
/** How long Santa lies in the snow, glowing, before the winter lists open: his fall plus half a second to enjoy the shot. */
const FALL_MS = 1600;

function Leg({ back = false, stride, target }: { back?: boolean; stride: ReturnType<typeof useSharedValue<number>>; target: boolean }) {
  const c = useThemeColors();
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${(back ? -1 : 1) * stride.value * 30}deg` }] }));
  return (
    <Animated.View style={[{ position: "absolute", left: (back ? 196 : 250) * SCALE - 9, top: 290 * SCALE, width: 18, height: 34, alignItems: "center", transformOrigin: "50% 0%" }, swing]}>
      <View style={{ width: 16, height: 18, borderRadius: 8, backgroundColor: target ? c.santaTarget : back ? c.festiveBerry : c.festiveRed }} />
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

/** The whole screen turns one even hot orange while a finger rests on Santa, like a gunslinger's slowed-down focus. This part lies behind him; DeadEyeBar covers the bottom bar. */
function DeadEye({ on, width, height, lift }: { on: boolean; width: number; height: number; lift: number }) {
  const c = useThemeColors();
  const shown = useSharedValue(0);
  useEffect(() => { shown.value = withTiming(on ? DEAD_EYE_OPACITY : 0, { duration: DEAD_EYE_MS, easing: Easing.out(Easing.cubic) }); }, [on, shown]);
  const haze = useAnimatedStyle(() => ({ opacity: shown.value }));
  return <Animated.View pointerEvents="none" accessible={false} testID="santa-deadeye" style={[{ position: "absolute", left: 0, bottom: lift, width, height, backgroundColor: c.deadEye }, haze]} />;
}

/** The hot red glow around the target: his own outline again, a little larger each time, so the glow follows his shape as on the website. */
function TargetGlow() {
  const c = useThemeColors();
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE }}>
      {[{ grow: 1.24, opacity: 0.22 }, { grow: 1.15, opacity: 0.38 }, { grow: 1.07, opacity: 0.7 }].map((ring) => (
        <Image key={ring.grow} source={require("@/assets/santa.webp")} tintColor={c.santaTarget} style={{ position: "absolute", left: 0, top: -SIZE * 0.04, width: SIZE, height: SIZE * 1.28, opacity: ring.opacity, transform: [{ scale: ring.grow }] }} contentFit="fill" accessible={false} />
      ))}
    </View>
  );
}

/**
 * Santa runs along the bottom of the Lists screen from December 20 to 27. A tap knocks him over and opens the winter
 * game lists; holding a finger on him first takes aim (Dead Eye: the screen turns orange, he runs in slow motion and
 * glows red), letting go shoots, and sliding the finger away calls it off. For a signed-in member each hit can earn the next Santa achievement, which the server decides.
 */
export function RunningSanta() {
  const sample = useSampleData();
  const reduce = useReduceMotion();
  const { userId } = useAccount();
  const toast = useToast();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { width, height } = useWindowDimensions();
  const [hidden, setHidden] = useState(false);
  const [hit, setHit] = useState(false);
  const [aiming, setAiming] = useState(false);
  // Santa achievements still to earn; unknown (null) for a visitor without an account, who can always play.
  const [remaining, setRemaining] = useState<number | null>(null);
  const season = !sample && isSantaSeason();
  const x = useSharedValue(-SIZE);
  const stride = useSharedValue(0);
  const fall = useSharedValue(0);
  const puffClock = useSharedValue(0);
  // One clock drives the lap, the steps and the snow, so slow motion changes their speed in place and Santa never jumps.
  const elapsed = useSharedValue(0);
  const speed = useSharedValue(1);
  const lap = useSharedValue(width);
  const frame = useFrameCallback((info) => {
    "worklet";
    elapsed.value += Math.min(info.timeSincePreviousFrame ?? 16, 64) * speed.value;
    const t = elapsed.value;
    x.value = -SIZE + ((t % LAP_MS) / LAP_MS) * (lap.value + SIZE);
    stride.value = Math.sin((t / STEP_MS) * 2 * Math.PI);
    puffClock.value = (t % PUFF_MS) / PUFF_MS;
  }, false);
  const touch = useRef<{ x: number; y: number; cancelled: boolean } | null>(null);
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
    lap.value = width;
    if (!showing || hit) { frame.setActive(false); return; }
    if (reduce) {
      frame.setActive(false);
      x.value = 16;
      stride.value = 0;
      puffClock.value = 0;
      return;
    }
    frame.setActive(true);
    return () => frame.setActive(false);
  }, [showing, hit, reduce, width, x, stride, puffClock, lap, frame]);
  useEffect(() => { speed.value = withTiming(aiming ? AIM_SPEED : 1, { duration: 250, easing: Easing.out(Easing.cubic) }); }, [aiming, speed]);

  const run = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.abs(stride.value) * -5 + fall.value * 26 }, { rotate: `${fall.value * 82}deg` }],
  }));

  // The strip of orange over the bottom bar follows the same switch, and goes out if Santa leaves the screen.
  const barHeight = clearance > 0 ? clearance - 12 : Platform.OS === "ios" ? Math.max(insets.bottom, 83) + 8 : insets.bottom + 2;
  const lit = showing && (aiming || hit);
  // With the floating bar, the strip also reaches over the snow lying on top of it, so that turns orange too.
  const capLift = clearance > 0 ? 24 : 0;
  useEffect(() => { setDeadEye(lit, barHeight + capLift); return () => setDeadEye(false, barHeight + capLift); }, [lit, barHeight, capLift]);

  if (!showing) return null;

  const open = () => router.navigate({ pathname: "/search", params: { q: "winter", at: String(Date.now()) } });
  const shoot = () => {
    if (hit) return;
    setAiming(false);
    const saved = userId ? recordSantaHit().then((answer) => answer.earned).catch(() => null) : Promise.resolve(null);
    void saved.then((earned) => {
      toast.show({ message: earned ? `Achievement unlocked: ${earned.title}` : "Got him! Here are the winter game lists.", symbol: "trophy", duration: 6000 });
      // The next lap needs its own started run, and Santa stays away once every achievement is earned.
      if (userId) startSantaRun().then((next) => setRemaining(next.remaining)).catch(() => undefined);
    });
    if (reduce) return open();
    setHit(true);
    fall.value = withSpring(1, { dampingRatio: 0.8, duration: tempo.screen });
    timer.current = setTimeout(() => {
      open();
      fall.value = 0;
      // The next lap starts from the left edge again.
      elapsed.value = 0;
      setHit(false);
    }, FALL_MS);
  };

  // Holding takes aim; letting go shoots. The touch stays with Santa as he runs on under a still finger.
  const begin = (event: GestureResponderEvent) => {
    if (hit) return;
    touch.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY, cancelled: false };
    if (!reduce) { setAiming(true); tick(); }
  };
  const move = (event: GestureResponderEvent) => {
    const active = touch.current;
    if (!active || active.cancelled) return;
    if (Math.hypot(event.nativeEvent.pageX - active.x, event.nativeEvent.pageY - active.y) > AIM_SLACK) {
      active.cancelled = true;
      setAiming(false);
    }
  };
  const release = () => {
    const active = touch.current;
    touch.current = null;
    setAiming(false);
    if (active && !active.cancelled) shoot();
  };
  const cancel = () => { touch.current = null; setAiming(false); };
  const target = aiming || hit;

  // His boots sink a little into the snow lying on the bottom bar (SnowCap), so he runs on it rather than above it.
  const bottom = barHeight;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom, height: SIZE }}>
      <DeadEye on={target} width={width} height={height - bottom - capLift} lift={capLift} />
      <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: 0, bottom: 0, width: SIZE, height: SIZE }, run]}>
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel="Santa. Hold to take aim, let go to knock him over and open the winter game lists"
          accessibilityActions={[{ name: "activate" }]}
          onAccessibilityAction={shoot}
          onAccessibilityTap={shoot}
          onStartShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={begin}
          onResponderMove={move}
          onResponderRelease={release}
          onResponderTerminate={cancel}
          testID="running-santa"
          style={{ width: SIZE, height: SIZE }}
        >
          {target ? <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE, transformOrigin: "50% 90%" }, body]}><TargetGlow /></Animated.View> : null}
          <Animated.View style={[{ width: SIZE, height: SIZE, overflow: "hidden", transformOrigin: "50% 90%" }, body]}>
            <Leg back stride={stride} target={target} />
            <Leg stride={stride} target={target} />
            <Image source={require("@/assets/santa.webp")} style={{ position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE * 1.28 }} contentFit="fill" accessible={false} />
            {/* The target lights up as on the website: a hot yellow wash over him, so his beard and trim glow yellow and his suit burns red. */}
            {target ? <Image source={require("@/assets/santa.webp")} tintColor={c.santaGlow} style={{ position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE * 1.28, opacity: 0.5 }} contentFit="fill" accessible={false} /> : null}
          </Animated.View>
          {/* In Dead Eye and once he is hit the kicked-up snow disappears, so only Santa stands out. */}
          {target ? null : <KickedSnow stride={stride} clock={puffClock} still={reduce} />}
        </View>
      </Animated.View>
      {hit ? null : (
        <Pressable onPress={() => setHidden(true)} accessibilityRole="button" accessibilityLabel="Hide Santa" className="active:opacity-60" style={{ position: "absolute", right: 8, bottom: 0, width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
          <SymbolView {...symbolProps("xmark")} size={14} tintColor={c.mutedForeground} />
        </Pressable>
      )}
    </View>
  );
}
