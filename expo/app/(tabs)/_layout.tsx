import { NativeTabs } from "expo-router/native-tabs";
import { Platform, View } from "react-native";

import { AndroidTabBarSnow } from "@/components/SnowCap";
import { usePlatformTabsOptions } from "@/components/native";
import { accent, accentTint, tabs } from "@/lib/tabs";

export default function TabsLayout() {
  const options = usePlatformTabsOptions();
  return (
    <View style={{ flex: 1 }}>
      <NativeTabs
        {...options}
        tintColor={accent}
        indicatorColor={accentTint}
        labelVisibilityMode="labeled"
      >
        {tabs.map((tab) => (
          <NativeTabs.Trigger key={tab.name} name={tab.name}>
            <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
            <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
      {/* Android's bar runs edge to edge at a fixed height, so the snow can rest on it; the iPhone's floating bar gives no size to rest on. */}
      {Platform.OS === "android" ? <AndroidTabBarSnow /> : null}
    </View>
  );
}
