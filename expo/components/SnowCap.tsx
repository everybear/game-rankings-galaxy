import { useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { rand } from "@/components/ui/scene";
import { useSampleData } from "@/lib/sample-data";
import { isSnowSeason } from "@/lib/seasonal";
import { useThemeColors } from "@/lib/theme";

/** How far the snow stands above the edge it rests on, and how far it drips down over it. */
const RISE = 16;
const HANG = 13;
/** Height of Android's Material bottom navigation bar, without the system inset under it. */
const ANDROID_BAR = 80;

/** The snow's outline for a bar `width` wide whose top corners are rounded by `radius`: rolling mounds on top, drips along the bottom. */
export function snowCapPath(width: number, radius: number): string {
  const x0 = radius > 0 ? 10 : -6;
  const x1 = width - x0;
  // How far the bar's top edge has curved away at x, so the snow follows a capsule's shoulders.
  const edge = (x: number) => {
    const d = Math.min(x, width - x);
    if (radius <= 0 || d >= radius) return RISE;
    return RISE + radius - Math.sqrt(Math.max(0, radius * radius - (radius - d) * (radius - d)));
  };
  // The mounds thin out toward the ends but never to a sharp point.
  const taper = (x: number) => Math.max(0.45, Math.min(1, Math.min(x - x0, x1 - x) / 40));
  const mounds = Math.max(3, Math.round((x1 - x0) / 36));
  const top = Array.from({ length: mounds + 1 }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / mounds;
    const lift = i % 2 === 0 ? 3 + rand(i, 7) * 3 : 9 + rand(i, 8) * 6;
    return [x, edge(x) - lift * taper(x)] as const;
  });
  let d = `M${x0 + 5} ${edge(x0) + 4} Q${x0 - 3} ${edge(x0) + 2} ${top[0]![0]} ${top[0]![1]}`;
  for (let i = 1; i < top.length - 1; i += 1) {
    const [x, y] = top[i]!;
    const [nx, ny] = top[i + 1]!;
    d += ` Q${x} ${y} ${(x + nx) / 2} ${(y + ny) / 2}`;
  }
  d += ` L${x1} ${top[top.length - 1]![1]} Q${x1 + 3} ${edge(x1) + 2} ${x1 - 5} ${edge(x1) + 4}`;
  // Back along the underside, right to left, letting a drip hang every so often.
  const drips = Math.max(2, Math.round((x1 - x0 - 60) / 48));
  for (let i = drips - 1; i >= 0; i -= 1) {
    const cx = x0 + 30 + ((x1 - x0 - 60) * (i + 0.25 + rand(i, 11) * 0.5)) / drips;
    const half = 5 + rand(i, 12) * 3;
    const y = edge(cx) + 3;
    const depth = 3 + rand(i, 13) * (HANG - 5);
    d += ` L${cx + half + 4} ${y} C${cx + half} ${y} ${cx + half} ${y + depth} ${cx} ${y + depth} C${cx - half} ${y + depth} ${cx - half} ${y} ${cx - half - 4} ${y}`;
  }
  return `${d} Z`;
}

function useSnowCapShown(): boolean {
  const sample = useSampleData();
  return !sample && isSnowSeason();
}

/**
 * A layer of winter snow that rests on the top edge of the bar it is placed in and drips over it. Put it inside the
 * bar's own box; it positions itself on that box's top edge. Decoration only, and never in store screenshots.
 */
export function SnowCap({ width, radius = 0 }: { width: number; radius?: number }) {
  const c = useThemeColors();
  const shown = useSnowCapShown();
  if (!shown || width < 80) return null;
  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      testID="snow-cap"
      style={{ position: "absolute", left: 0, top: -RISE, width, height: RISE + HANG + 2 }}
    >
      <Svg width={width} height={RISE + HANG + 2}>
        <Path d={snowCapPath(width, radius)} fill={c.snowDrift} stroke={c.snowEdge} strokeWidth={1} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

/** The same snow for Android's own bottom bar, which runs edge to edge: laid over the tab screens, resting on the bar's top. */
export function AndroidTabBarSnow() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: ANDROID_BAR + insets.bottom, height: 0 }}>
      <SnowCap width={width} />
    </View>
  );
}
