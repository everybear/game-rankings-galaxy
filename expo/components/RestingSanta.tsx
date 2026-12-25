import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import Animated, { cancelAnimation, type SharedValue, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { G, Path, Text as SvgText } from "react-native-svg";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { useReduceMotion } from "@/lib/motion";
import { useSampleData } from "@/lib/sample-data";
import { isNewYearSantaSeason, isSantaRestSeason, newYearNumber } from "@/lib/seasonal";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const SIZE = 132;
const SCALE = SIZE / 400;
/** One full breath, in and out: fast, because he is out of breath. */
const BREATH_MS = 1150;
// Clouds of breath leaving his mouth (radius in the 400-unit drawing, and how far into the breath each starts).
const CLOUDS = [{ r: 9, lead: 0 }, { r: 13, lead: 0.19 }, { r: 7, lead: 0.38 }];

function Cloud({ cloud, clock }: { cloud: (typeof CLOUDS)[number]; clock: SharedValue<number> }) {
  const c = useThemeColors();
  const r = cloud.r * SCALE;
  const drift = useAnimatedStyle(() => {
    // Nothing shows while he breathes in (first half); the cloud leaves on the way out.
    const t = (clock.value + 1 - cloud.lead) % 1;
    const out = t < 0.52 ? 0 : (t - 0.52) / 0.48;
    const eased = 1 - (1 - out) * (1 - out);
    return {
      opacity: out === 0 ? 0 : out < 0.2 ? (out / 0.2) * 0.85 : 0.85 * (1 - (out - 0.2) / 0.8),
      transform: [{ translateX: -90 * SCALE * eased }, { translateY: -46 * SCALE * eased }, { scale: 0.2 + 1.5 * eased }],
    };
  });
  return <Animated.View style={[{ position: "absolute", left: 160 * SCALE - r, top: 150 * SCALE - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: c.snowDrift }, drift]} />;
}

/** One flicker of the sparkler. */
const SPARK_MS = 450;
// Sparks flying off the sparkler's tip: direction in degrees, length (400-unit drawing), and how far into the flicker each starts.
const SPARKS = [
  { a: 0, l: 39, lead: 0 }, { a: 38, l: 27, lead: 0.47 }, { a: 74, l: 36, lead: 0.2 }, { a: 112, l: 24, lead: 0.73 }, { a: 150, l: 33, lead: 0.33 },
  { a: 186, l: 26, lead: 0.89 }, { a: 222, l: 38, lead: 0.11 }, { a: 258, l: 24, lead: 0.6 }, { a: 296, l: 35, lead: 0.4 }, { a: 330, l: 26, lead: 0.8 },
];
/** Where the sparkler's tip sits in the 400-unit drawing. */
const TIP = { x: 38, y: 20 };

function Spark({ spark, clock, still }: { spark: (typeof SPARKS)[number]; clock: SharedValue<number>; still: boolean }) {
  const c = useThemeColors();
  const length = spark.l * SCALE;
  const fly = useAnimatedStyle(() => {
    const t = still ? 0.4 : (clock.value + spark.lead) % 1;
    return { opacity: t < 0.25 ? t / 0.25 : 1 - (t - 0.25) / 0.75, transform: [{ rotate: `${spark.a}deg` }, { scale: 0.25 + 1.05 * t }] };
  });
  // A thin line that starts at the tip and points outward; rotating around the tip aims it.
  return (
    <Animated.View style={[{ position: "absolute", left: TIP.x * SCALE - 1.5, top: TIP.y * SCALE - length, width: 3, height: length, transformOrigin: "50% 100%" }, fly]}>
      <View style={{ width: 3, height: length - 4, borderRadius: 1.5, backgroundColor: spark.a % 3 === 0 ? c.newYearGold : c.newYearSpark }} />
    </Animated.View>
  );
}

/** The year as novelty glasses on Santa's nose, in sparkly yellow, and the lit sparkler in his hand. */
function NewYearExtras({ year, clock, still }: { year: number; clock: SharedValue<number>; still: boolean }) {
  const c = useThemeColors();
  const core = useAnimatedStyle(() => ({ transform: [{ scale: still ? 1 : 1 + 0.45 * Math.abs(Math.sin(clock.value * Math.PI * 2.5)) }] }));
  // The glasses shimmer: they never fade far, so the year stays readable.
  const glint = useAnimatedStyle(() => ({ opacity: still ? 1 : 0.8 + 0.2 * Math.abs(Math.sin(clock.value * Math.PI)) }));
  return (
    <>
      <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE * 1.07 }, glint]}>
        <Svg width={SIZE} height={SIZE * 1.07} viewBox="0 0 400 428">
          <G transform="translate(190 108) rotate(16)">
            <Path d="M34 -4 L66 0" stroke={c.newYearGoldDeep} strokeWidth={5} strokeLinecap="round" />
            <SvgText textAnchor="middle" y={15} fontSize={42} fontFamily="Anton_400Regular" letterSpacing={1} fill={c.newYearGoldDeep} stroke={c.newYearGoldDeep} strokeWidth={6} strokeLinejoin="round">{String(year)}</SvgText>
            <SvgText textAnchor="middle" y={15} fontSize={42} fontFamily="Anton_400Regular" letterSpacing={1} fill={c.newYearGold}>{String(year)}</SvgText>
            <Path d="M-42 -31 Q-40.5 -23.5 -33 -22 Q-40.5 -20.5 -42 -13 Q-43.5 -20.5 -51 -22 Q-43.5 -23.5 -42 -31 Z" fill={c.newYearSpark} />
            <Path d="M40 -33 Q41.2 -27.2 47 -26 Q41.2 -24.8 40 -19 Q38.8 -24.8 33 -26 Q38.8 -27.2 40 -33 Z" fill={c.newYearSpark} />
          </G>
        </Svg>
      </Animated.View>
      {SPARKS.map((spark) => <Spark key={spark.a} spark={spark} clock={clock} still={still} />)}
      <Animated.View style={[{ position: "absolute", left: TIP.x * SCALE - 4, top: TIP.y * SCALE - 4, width: 8, height: 8, borderRadius: 4, backgroundColor: c.newYearSpark, boxShadow: `0 0 8px 2px ${c.newYearGold}` }, core]} />
    </>
  );
}

/**
 * Santa after his last run, sitting in the snow in the right corner of the Lists screen:
 * December 28 to 30 worn out and breathing heavily; December 31 and January 1 rested, wearing sparkly
 * glasses of the new year and holding a lit sparkler. Then he is gone until next December.
 */
export function RestingSanta() {
  const sample = useSampleData();
  const reduce = useReduceMotion();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const [hidden, setHidden] = useState(false);
  const mode = isSantaRestSeason() ? "rest" : isNewYearSantaSeason() ? "newyear" : null;
  const showing = !sample && !hidden && mode !== null;
  const chest = useSharedValue(0);
  const clock = useSharedValue(0);

  useEffect(() => {
    if (!showing || reduce) { chest.value = 0; clock.value = 0; return; }
    if (mode === "newyear") {
      // No panting on New Year: only the sparkler's flicker runs.
      chest.value = 0;
      clock.value = withRepeat(withTiming(1, { duration: SPARK_MS, easing: Easing.linear }), -1);
      return () => { cancelAnimation(clock); };
    }
    chest.value = withRepeat(withSequence(
      withTiming(1, { duration: BREATH_MS * 0.45, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: BREATH_MS * 0.55, easing: Easing.in(Easing.quad) }),
    ), -1);
    clock.value = withRepeat(withTiming(1, { duration: BREATH_MS, easing: Easing.linear }), -1);
    return () => { cancelAnimation(chest); cancelAnimation(clock); };
  }, [showing, reduce, mode, chest, clock]);

  const breathing = useAnimatedStyle(() => ({
    transform: [{ scaleX: 1 + 0.035 * chest.value }, { scaleY: 1 + 0.075 * chest.value }, { rotate: `${-1.2 * chest.value}deg` }],
  }));

  if (!showing) return null;
  // A little lower than the running Santa, so the drift he sits in merges with the snow lying on the bottom bar.
  const bottom = clearance > 0 ? clearance - 26 : Platform.OS === "ios" ? Math.max(insets.bottom, 83) + 8 : insets.bottom + 2;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom, height: SIZE }}>
      <View pointerEvents="none" accessible accessibilityRole="image" accessibilityLabel={mode === "rest" ? "Santa sitting in the snow, out of breath" : `Santa sitting in the snow with ${newYearNumber()} glasses and a lit sparkler`} style={{ position: "absolute", right: 26, bottom: 0, width: SIZE, height: SIZE * 1.07, overflow: "visible" }}>
        <Svg width={SIZE} height={SIZE * 1.07} viewBox="0 0 400 428" style={{ position: "absolute", left: 0, top: 0 }}>
          <Path d="M-6 404 Q4 330 70 338 Q120 312 190 330 Q260 306 330 328 Q396 326 408 404 Z" fill={c.snowEdge} />
        </Svg>
        <Animated.View style={[{ position: "absolute", left: 0, top: -22 * SCALE, width: SIZE, height: SIZE, transformOrigin: "62.5% 100%" }, breathing]}>
          <Image source={mode === "rest" ? require("@/assets/santa-tired.webp") : require("@/assets/santa-new-year.webp")} style={{ width: SIZE, height: SIZE }} contentFit="fill" accessible={false} />
        </Animated.View>
        {mode === "newyear" ? <NewYearExtras year={newYearNumber()} clock={clock} still={reduce} /> : reduce ? null : CLOUDS.map((cloud) => <Cloud key={cloud.lead} cloud={cloud} clock={clock} />)}
        <Svg width={SIZE} height={SIZE * 1.07} viewBox="0 0 400 428" style={{ position: "absolute", left: 0, top: 0 }}>
          <Path d="M-10 410 Q-4 356 40 362 Q78 342 128 358 Q176 344 222 360 Q272 346 318 360 Q372 350 410 410 Q384 424 352 411 Q320 425 286 411 Q252 425 218 411 Q184 425 150 411 Q116 425 82 411 Q48 425 20 411 Q4 420 -10 410 Z" fill={c.snowDrift} stroke={c.snowEdge} strokeWidth={2} strokeLinejoin="round" />
        </Svg>
      </View>
      <Pressable onPress={() => setHidden(true)} accessibilityRole="button" accessibilityLabel="Hide Santa" className="active:opacity-60" style={{ position: "absolute", right: SIZE + 26, bottom: 14, width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
        <SymbolView {...symbolProps("xmark")} size={14} tintColor={c.mutedForeground} />
      </Pressable>
    </View>
  );
}
