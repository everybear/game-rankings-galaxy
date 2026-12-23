import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { space } from "@/lib/theme";

/** Padding for a tab screen's scroll content: iOS insets it for the status and tab bars itself. */
export function useTabPadding(): { paddingTop: number; paddingBottom: number } {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return { paddingTop: Platform.OS === "ios" ? 0 : insets.top, paddingBottom: clearance + space.group };
}
