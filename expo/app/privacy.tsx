import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenTitle } from "@/components/Screen";
import { Button } from "@/components/ui/Button";
import { getSiteLinks } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

const points = [
  "Browsing lists and games needs no account, and the app saves nothing about you while you do.",
  "With an account we keep your email, your gamer username, the games and lists you heart and the game lists you make. It is the same account as on gameode.net.",
  "Your game lists are private until you choose to show one on your public profile.",
  "What you type in search is sent to gameode to find matches and is not saved.",
  "Game pictures load straight from each game's store, which sees your device's request like any website does.",
  "The app shows no ads and uses no tracking.",
  "You can delete your account and everything saved with it from the Me tab at any time.",
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const [problem, setProblem] = useState(false);
  const open = async () => {
    setProblem(false);
    try {
      const links = await getSiteLinks();
      await WebBrowser.openBrowserAsync(links.privacyUrl);
    } catch {
      setProblem(true);
    }
  };
  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: insets.bottom + space.group, gap: space.item }}>
      <ScreenTitle>Privacy</ScreenTitle>
      {points.map((point) => (
        <Text key={point} className="text-[17px] leading-[24px] text-foreground">{point}</Text>
      ))}
      <Button variant="tinted" className="mt-item" onPress={open}>Read the full privacy policy</Button>
      {problem ? <Text accessibilityRole="alert" className="text-[15px] leading-[22px] text-foreground">The policy could not be opened. Check your connection and try again.</Text> : null}
    </ScrollView>
  );
}
