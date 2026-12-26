import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
const gameode = {
  background: "#0a0a13",
  foreground: "#f1f1f8",
  card: "#151421",
  cardForeground: "#f1f1f8",
  primary: "#93f64e",
  primaryForeground: "#0a0a13",
  secondary: "#1e1e2b",
  secondaryForeground: "#f1f1f8",
  muted: "#1e1e2b",
  mutedForeground: "#9d9dab",
  // Hearts only.
  accent: "#ff80d0",
  // Christmas wishlist only.
  festiveRed: "#ff4f6d",
  festiveBerry: "#b3203a",
  festiveGround: "#2d151f",
  festiveGreen: "#1f7a4d",
  festiveLeaf: "#5fcf8a",
  festiveLight: "#ffe9c4",
  // The snow Santa kicks up; drawn in code only, so it has no class in global.css.
  snowDrift: "#f8fafd",
  snowEdge: "#c5d3e4",
  // Dead Eye: the even hot orange over the whole screen while a finger rests on Santa, and the burning red he turns; drawn in code only.
  deadEye: "#ff8c14",
  deadEyeDeep: "#8c3800",
  // His legs under the website's target highlight; the rest of him is the picture santa-target.webp.
  santaTargetSuit: "#ff887d",
  santaTargetBack: "#ff4463",
  santaTargetTrim: "#ffff50",
  santaTargetBoot: "#71101d",
  santaTargetBootEdge: "#ffa872",
  // New Year Santa's year glasses and sparkler; drawn in code only.
  newYearGold: "#ffd83a",
  newYearGoldDeep: "#9a6a00",
  newYearSpark: "#fff7c9",
  destructive: "#f94144",
  destructiveForeground: "#0a0a13",
  border: "#313142",
  input: "#1e1e2b",
} as const;

// A lit arcade marquee over shelves of real game covers: dark in both appearances, as the website is.
export const palette = { light: gameode, dark: gameode } as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  // gameode is dark in both appearances, like the website, so nothing follows the system setting.
  return "dark";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
