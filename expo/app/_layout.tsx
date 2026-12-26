// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import { Anton_400Regular, useFonts } from "@expo-google-fonts/anton";
import { Stack, ThemeProvider, useGlobalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colorScheme } from "nativewind";
import { useEffect, useLayoutEffect } from "react";
import { Appearance, Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { LovableApiGate } from "../components/lovable-api-gate";
import { LovablePreviewErrorReporter } from "../components/lovable-preview-error-reporter";
import { isEmbeddedWeb, LovablePreviewSafeArea } from "../components/lovable-preview-safe-area";
import { LovablePreviewTextSelection } from "../components/lovable-preview-text-selection";
import { LovableSimulatorGuard } from "../components/lovable-simulator-guard";
import { platformStackOptions } from "../components/native/stackOptions";
import { OSBridge } from "../components/os/OSBridge";
import { ExpandHost } from "../components/ui/ExpandCard";
import { AccountProvider } from "../lib/account";
import { setSampleData } from "../lib/sample-data";
import { ReduceMotionSync, useEntranceReady } from "../lib/motion";
import { navigationThemes, palette, useAppColorScheme } from "../lib/theme";
import { ToastHost } from "../components/ui/Toast";
import { Snow } from "../components/Snow";
import { DeadEyeBar } from "../components/DeadEyeBar";

// gameode is dark-only: pin the phone's bars and system controls to dark too, whatever the phone is set to.
if (Platform.OS !== "web") Appearance.setColorScheme("dark");

// Only Quick view has a document; the phone's type check has no DOM types.
declare const document: {
  documentElement: { classList: { toggle(token: string, force?: boolean): void } };
};

// A screen opened directly by a reload gets the home screen under it, so back works.
// Resolved from existing routes: an anchor naming a missing route throws on launch.
const homeRoutes =
  __DEV__ && isEmbeddedWeb
    ? require.context("./", true, /^\.\/(?:(?:\([^/]+\)\/)?index|\([^/]+\)\/_layout)\.[jt]sx?$/)
    : null;

/** Returns the route name of the app's home screen, or undefined when there is no single one. */
function findHomeRoute(routeFiles: string[]): string | undefined {
  const groups = routeFiles
    .filter((file) => /\/index\.[jt]sx?$/.test(file))
    .map((file) => /^\.\/(\([^/]+\))\//.exec(file)?.[1]);
  if (groups.includes(undefined)) return "index";
  if (groups.length !== 1) return undefined;
  // A group without its own _layout names its home route "(group)/index".
  const group = groups[0];
  // Expo Router splits an array group such as "(home,search)" into routes named per member.
  if (group?.includes(",")) return undefined;
  return routeFiles.some((file) => file.startsWith(`./${group}/_layout.`)) ? group : `${group}/index`;
}

export const unstable_settings = {
  get anchor() {
    return homeRoutes ? findHomeRoute(homeRoutes.keys()) : undefined;
  },
};

// Screens pushed over the tabs keep the system's back button on a bar the color of the ground.
const pushed = {
  headerShown: true,
  title: "",
  headerBackButtonDisplayMode: "minimal",
  headerShadowVisible: false,
  headerStyle: { backgroundColor: palette.dark.background },
  headerTintColor: palette.dark.foreground,
} as const;

/** Store screenshots: a link carrying `lovable-sample-data=1` shows a made-up member, `=0` ends it. */
function SampleDataLink() {
  const flag = useGlobalSearchParams<{ "lovable-sample-data"?: string }>()["lovable-sample-data"];
  useEffect(() => {
    if (flag === "1") setSampleData(true);
    else if (flag === "0") setSampleData(false);
  }, [flag]);
  return null;
}

export default function RootLayout() {
  const scheme = useAppColorScheme();
  const entranceReady = useEntranceReady();
  // The marquee face; a failed load falls back to the system face rather than holding the app.
  const [fontsLoaded, fontsFailed] = useFonts({ Anton_400Regular });

  useLayoutEffect(() => {
    // Native applies app.json's userInterfaceStyle itself; on web nothing reads it, so seed NativeWind's store.
    if (Platform.OS !== "web") return;
    colorScheme.set("dark");
  }, []);

  useLayoutEffect(() => {
    // NativeWind's web store follows the OS while unpinned but only toggles <html>'s `dark` class from set().
    if (Platform.OS !== "web") return;
    document.documentElement.classList.toggle("dark", scheme === "dark");
  }, [scheme]);

  // A few milliseconds on Android and web, while storage answers which screens have had their entrance.
  if (!entranceReady || (!fontsLoaded && !fontsFailed)) return null;

  return (
    // Native gesture components need this root, and Expo Router does not provide it.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <LovablePreviewErrorReporter>
          <LovablePreviewSafeArea>
            <LovableSimulatorGuard>
              <ThemeProvider value={navigationThemes[scheme]}>
                <LovablePreviewTextSelection />
                <ReduceMotionSync />
                <OSBridge />
                <SampleDataLink />
                <StatusBar style="light" />
                <AccountProvider>
                  <LovableApiGate>
                    <ExpandHost>
                      <Stack
                        screenOptions={{
                          headerShown: false,
                          ...platformStackOptions,
                          // Pushed screens set the status bar themselves; keep its text light on the dark ground.
                          statusBarStyle: "light",
                          contentStyle: { backgroundColor: palette.dark.background },
                        }}
                      >
                        <Stack.Screen name="(tabs)" />
                        <Stack.Screen name="list/[slug]" options={pushed} />
                        <Stack.Screen name="game/[slug]" options={pushed} />
                        <Stack.Screen name="my-list/[id]" options={pushed} />
                        <Stack.Screen name="add-to-list" options={pushed} />
                        <Stack.Screen name="friends" options={pushed} />
                        <Stack.Screen name="member/[username]" options={pushed} />
                        <Stack.Screen name="member-list/[id]" options={pushed} />
                        <Stack.Screen name="sign-in" options={pushed} />
                        <Stack.Screen name="privacy" options={pushed} />
                        <Stack.Screen name="delete-account" options={pushed} />
                      </Stack>
                    </ExpandHost>
                  </LovableApiGate>
                </AccountProvider>
                <Snow />
                <DeadEyeBar />
                <ToastHost />
              </ThemeProvider>
            </LovableSimulatorGuard>
          </LovablePreviewSafeArea>
        </LovablePreviewErrorReporter>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
