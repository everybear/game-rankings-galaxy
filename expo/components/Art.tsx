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
};

/** Store artwork, always shown whole and never cropped; a controller mark stands in when a store has none. */
export function Art({ uri, fallback = null, ratio, radius = 0, label, style }: ArtProps) {
  const c = useThemeColors();
  const [source, setSource] = useState(uri ?? fallback);
  useEffect(() => setSource(uri ?? fallback), [uri, fallback]);
  return (
    <View
      style={[
        { aspectRatio: ratio, borderRadius: radius, overflow: "hidden", backgroundColor: c.card, borderWidth: radius ? hairline : 0, borderColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
        style,
      ]}
    >
      {source ? (
        <Image
          source={{ uri: source }}
          style={{ width: "100%", height: "100%" }}
          contentFit="contain"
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
