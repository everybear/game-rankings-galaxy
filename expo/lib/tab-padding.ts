import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { space } from "@/lib/theme";

/**
 * Padding for a tab screen's scroll content, clear of the status bar and the tab bar. The list must set
 * contentInsetAdjustmentBehavior="never": iOS insets only the first tab's list by itself, not the others.
 */
export function useTabPadding(): { paddingTop: number; paddingBottom: number } {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return { paddingTop: insets.top, paddingBottom: clearance + space.group };
}
