import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { hairline, useThemeColors } from "@/lib/theme";

export const WIDE = 460 / 215;
export const TALL = 2 / 3;

type ArtProps = {
  /** The picture to try first, straight from the game's store. */
  uri: string | null;
  /** Shown whole in the same frame when the first is missing at the store. */
  fallback?: string | null;
  ratio: number;
  radius?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
  /** How far a tall card zooms in on the title (1 to 3), set per game by the team only where no text is cut. */
  zoom?: number | undefined;
  /** The horizontal point the zoom heads for, 0 to 100; the center when missing. */
  focus?: number | null | undefined;
};

/** Where the banner sits, top to bottom, in the tall pictures Steam generates for older games (a banner on a blurred background). */
const STEAM_BAND_CENTER = 30.2;

/**
 * Store artwork, shown whole and never cropped; a controller mark stands in when a store has none.
 * The one exception matches the website: a tall card with a `zoom` enlarges its picture toward the title.
 */
export function Art({ uri, fallback = null, ratio, radius = 0, label, style, zoom, focus }: ArtProps) {
  const c = useThemeColors();
  const [source, setSource] = useState(uri ?? fallback);
  useEffect(() => setSource(uri ?? fallback), [uri, fallback]);
  const [height, setHeight] = useState(0);
  const zoomed = !!source && !!zoom && zoom > 1;
  // A tall picture with a zoom is one of Steam's generated ones: enlarge around its banner and move the banner toward the middle.
  const band = zoomed && source === uri && uri !== null;
  const shift = band ? (Math.min(50 - STEAM_BAND_CENTER, STEAM_BAND_CENTER * ((zoom ?? 1) - 1)) / 100) * height : 0;
  const fit = zoomed
    ? { transformOrigin: `${focus ?? 50}% ${band ? STEAM_BAND_CENTER : 50}%`, transform: [{ translateY: shift }, { scale: zoom ?? 1 }] }
    : null;
  return (
    <View
      onLayout={zoomed ? (e) => setHeight(e.nativeEvent.layout.height) : undefined}
      style={[
        { aspectRatio: ratio, borderRadius: radius, overflow: "hidden", backgroundColor: c.card, borderWidth: radius ? hairline : 0, borderColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
        style,
      ]}
    >
      {source ? (
        <Image
          source={{ uri: source }}
          style={[{ width: "100%", height: "100%" }, fit]}
          contentFit={band ? "cover" : "contain"}
          transition={200}
          accessibilityLabel={label}
          onError={() => setSource((now) => (fallback && now !== fallback ? fallback : null))}
        />
      ) : (
        <SymbolView {...symbolProps("gamecontroller")} size={28} tintColor={c.mutedForeground} />
      )}
    </View>
  );
}
