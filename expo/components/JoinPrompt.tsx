import { SymbolView } from "expo-symbols";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Props = { open: boolean; onClose: () => void; onJoin: () => void; onSignIn: () => void };

/** Shown when someone without an account taps a favorite button: invites them to join instead of jumping away. */
export function JoinPrompt({ open, onClose, onJoin, onSignIn }: Props) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: c.card, paddingBottom: space.group + insets.bottom }]}>
        <SymbolView {...symbolProps("heart.fill")} size={40} tintColor={c.accent} />
        <Text accessibilityRole="header" style={[styles.title, { color: c.foreground }]}>Join gameode to save favorites</Text>
        <Text style={[styles.body, { color: c.mutedForeground }]}>A free account keeps your favorite games and lists, here and on gameode.net.</Text>
        <Pressable accessibilityRole="button" onPress={onJoin} className="active:opacity-80" style={[styles.button, { backgroundColor: c.primary }]}>
          <Text style={[styles.label, { color: c.primaryForeground }]}>Join for free</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onSignIn} className="active:opacity-70" style={styles.button}>
          <Text style={[styles.label, { color: c.foreground }]}>I already have an account</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1 },
  sheet: { alignItems: "center", gap: space.item, padding: space.group, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  title: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  body: { fontSize: 17, lineHeight: 22, textAlign: "center", marginBottom: space.item },
  button: { alignSelf: "stretch", minHeight: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 17, fontWeight: "600" },
});
