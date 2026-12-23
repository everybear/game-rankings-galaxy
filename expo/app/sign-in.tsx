import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip, ScreenTitle } from "@/components/Screen";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/lib/account";
import { leave } from "@/lib/leave";
import { getSiteLinks } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { signInFailure, signInProblem } from "@/lib/sign-in-rules";
import { signIn } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

type Mode = "signin" | "signup";

export default function SignInScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const insets = useSafeAreaInsets();
  const { userId } = useAccount();
  const [mode, setMode] = useState<Mode>(params.mode === "signup" ? "signup" : "signin");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Signed in: back to where the person was.
  useEffect(() => {
    if (!userId) return;
    leave();
  }, [userId]);

  const submit = async () => {
    const address = email.trim();
    const problem = signInProblem(mode, { username, email, password });
    if (problem) {
      setMessage(problem);
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      if (mode === "signin") {
        await signIn(address, password);
      } else {
        // The confirmation email opens the website; without its address the email still arrives with the default link.
        const links = await getSiteLinks().catch(() => null);
        const { data, error } = await supabase.auth.signUp({
          email: address,
          password,
          options: { data: { display_name: username.trim() }, ...(links ? { emailRedirectTo: `${links.siteUrl}/auth` } : {}) },
        });
        if (error) throw error;
        if (!data.session) setMessage("Check your email to confirm your account, then sign in here.");
      }
    } catch (error) {
      setMessage(signInFailure(mode, error));
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    const address = email.trim();
    if (!address) {
      setMessage("Enter your account email first, then ask for a reset link.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const links = await getSiteLinks();
      const { error } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: links.resetPasswordUrl });
      if (error) throw error;
      setMessage("If an account exists for this email, a password-reset link is on its way. Check your spam folder too.");
    } catch {
      setMessage("Could not request a reset link. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView {...keyboardScrollProps} contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: insets.bottom + space.group, gap: space.item }}>
        <ScreenTitle>{mode === "signin" ? "Welcome back" : "Join gameode"}</ScreenTitle>
        <Text className="text-[17px] leading-[24px] text-muted-foreground">
          {mode === "signin" ? "The same account as on gameode.net: your favorites and game lists come with you." : "A free account keeps your favorite games and lets you make your own game lists."}
        </Text>
        <View className="flex-row gap-stack">
          <Chip label="Sign in" selected={mode === "signin"} onPress={() => { setMode("signin"); setMessage(null); }} />
          <Chip label="Create account" selected={mode === "signup"} onPress={() => { setMode("signup"); setMessage(null); }} />
        </View>
        {mode === "signup" ? (
          <Input value={username} onChangeText={setUsername} placeholder="Gamer username" accessibilityLabel="Gamer username" autoCapitalize="none" autoCorrect={false} textContentType="username" maxLength={24} />
        ) : null}
        {mode === "signup" ? (
          <Text className="text-[13px] leading-[18px] text-muted-foreground">Choose a custom username, not your real name. We use your email only to sign you in.</Text>
        ) : null}
        <Input value={email} onChangeText={setEmail} placeholder="Email" accessibilityLabel="Email" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" />
        <Input
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          accessibilityLabel="Password"
          secureTextEntry
          textContentType={mode === "signin" ? "password" : "newPassword"}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        {mode === "signup" ? (
          <Text className="text-[13px] leading-[18px] text-muted-foreground">Use at least 6 characters. We'll email you a link to confirm your account.</Text>
        ) : null}
        {message ? <Text accessibilityRole="alert" className="text-[15px] leading-[22px] text-foreground">{message}</Text> : null}
        <Button onPress={submit} disabled={busy}>{busy ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}</Button>
        {mode === "signin" ? (
          <Pressable accessibilityRole="button" disabled={busy} onPress={reset} className="min-h-[44px] justify-center active:opacity-70">
            <Text className="text-[15px] text-primary">Forgot password?</Text>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={() => router.push("/privacy")} className="min-h-[44px] justify-center active:opacity-70">
          <Text className="text-[15px] text-muted-foreground">How gameode handles your data</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
