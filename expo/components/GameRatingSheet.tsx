import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RateStars } from "@/components/RateStars";
import { UsernameForm } from "@/components/UsernameForm";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { type GetGameOutput, removeMyGameRating, saveMyGameRating } from "@/lib/api.gen";
import { space, useThemeColors } from "@/lib/theme";

export type MyGameRating = NonNullable<GetGameOutput["myRating"]>;

/** The longest comment the website accepts with a rating. */
const COMMENT_LENGTH = 500;

type Props = {
  open: boolean;
  gameId: string;
  title: string;
  current: MyGameRating | null;
  onClose: () => void;
  /** The saved rating, or null after it was removed. */
  onSaved: (rating: MyGameRating | null) => void;
};

/** The member's one rating of a game: stars, an optional comment, private unless they choose to share it. */
export function GameRatingSheet({ open, gameId, title, current, onClose, onSaved }: Props) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { me, meFailed } = useAccount();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [shared, setShared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStars(current?.rating ?? 0);
    setComment(current?.comment ?? "");
    setShared(current?.isPublic ?? false);
    setProblem(null);
  }, [open, current]);

  const save = async () => {
    if (!stars) {
      setProblem("Choose 1 to 5 stars first.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const saved = await saveMyGameRating({ gameId, rating: stars, comment: comment.trim(), isPublic: shared });
      onSaved({ ...saved, hidden: current?.hidden ?? false });
      toast.show({ message: `Saved: ${stars} of 5 for ${title}` });
      onClose();
    } catch {
      setProblem("Your rating could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await removeMyGameRating({ gameId });
      onSaved(null);
      toast.show({ message: "Your rating was removed" });
      onClose();
    } catch {
      setProblem("Your rating could not be removed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Pressable style={styles.fill} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { backgroundColor: c.card }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.item, padding: space.group, paddingBottom: space.group + insets.bottom }}>
            <Text accessibilityRole="header" className="font-display text-[22px] uppercase leading-[28px] text-foreground">{current ? "Your rating" : "Rate this game"}</Text>
            <Text className="text-[15px] leading-[20px] text-muted-foreground">{title}</Text>
            {!me ? (
              <Text className="text-[15px] leading-[20px] text-muted-foreground">{meFailed ? "Your account could not be loaded. Close this and try again." : "One moment…"}</Text>
            ) : !me.username ? (
              <UsernameForm why="Ratings are kept under your profile, so choose a gamer username first." />
            ) : (
              <>
                <RateStars value={stars} onChange={setStars} label={`Rate ${title}`} size={36} />
                <Input
                  value={comment}
                  onChangeText={setComment}
                  placeholder="What makes it worth playing, or not? (optional)"
                  accessibilityLabel="Comment, optional"
                  multiline
                  maxLength={COMMENT_LENGTH}
                  className="min-h-[88px]"
                  style={{ textAlignVertical: "top" }}
                />
                <View className="flex-row items-center gap-item">
                  <View className="flex-1 gap-inline">
                    <Text className="text-[15px] font-semibold leading-[20px] text-foreground">Share my rating and comment</Text>
                    <Text className="text-[13px] leading-[18px] text-muted-foreground">Private unless you switch this on. Shared ratings show your username on the game's page and count toward its score.</Text>
                  </View>
                  <Switch value={shared} onValueChange={setShared} accessibilityLabel="Share my rating and comment" trackColor={{ true: c.primary, false: c.secondary }} />
                </View>
                {current?.hidden ? <Text className="text-[13px] leading-[18px] text-muted-foreground">A moderator has hidden this rating from other people.</Text> : null}
                {problem ? <Text accessibilityRole="alert" className="text-[15px] leading-[20px] text-destructive">{problem}</Text> : null}
                <Button onPress={save} disabled={busy}>{busy ? "Saving…" : "Save rating"}</Button>
                {current ? <Button variant="ghost" onPress={remove} disabled={busy}>Remove my rating</Button> : null}
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sheet: { maxHeight: "85%", borderTopLeftRadius: 28, borderTopRightRadius: 28 },
});
