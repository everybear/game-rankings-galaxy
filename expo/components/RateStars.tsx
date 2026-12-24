import { SymbolView } from "expo-symbols";
import { useEffect, useRef } from "react";
import { Pressable, Text, View } from "react-native";

import { RatingInput } from "@/components/ui/RatingInput";
import { useAccount } from "@/lib/account";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** The word shown beside the stars for each rating; the same words as on gameode.net. */
export const starWords = ["", "Skip it", "It's okay", "Good", "Great", "Loved it"];

/** "4.3 / 5 from 12 readers", or the invitation shown while nobody has rated. */
export function readerScore(score: { average: number; votes: number } | null | undefined): string {
  if (!score || !score.votes) return "No ratings yet. Be the first.";
  return `${score.average.toFixed(1)} / 5 from ${score.votes} ${score.votes === 1 ? "reader" : "readers"}`;
}

/**
 * Runs `save` for a key with its latest value once the finger has rested, so dragging across the stars saves once.
 * A value still waiting when the screen closes is saved then, never dropped.
 */
export function useSettled(save: (key: string, stars: number) => void, wait = 450) {
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pending = useRef<Record<string, number>>({});
  const latest = useRef(save);
  latest.current = save;
  useEffect(() => () => {
    for (const timer of Object.values(timers.current)) clearTimeout(timer);
    for (const [key, stars] of Object.entries(pending.current)) latest.current(key, stars);
  }, []);
  return (key: string, stars: number) => {
    pending.current[key] = stars;
    const running = timers.current[key];
    if (running) clearTimeout(running);
    timers.current[key] = setTimeout(() => {
      const value = pending.current[key];
      delete pending.current[key];
      delete timers.current[key];
      if (value !== undefined) latest.current(key, value);
    }, wait);
  };
}

type Props = { value: number; onChange: (stars: number) => void; label: string; size?: number };

/** Five stars set by a tap or a drag, with a word for the rating; signed-out people get the pop-up inviting them to join. */
export function RateStars({ value, onChange, label, size = 30 }: Props) {
  const { userId, askToJoin } = useAccount();
  const c = useThemeColors();
  if (!userId) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}. Join gameode to rate.`}
        onPress={() => askToJoin("rate")}
        className="min-h-[44px] flex-row items-center self-start active:opacity-70"
        style={{ gap: 8 }}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <SymbolView key={n} {...symbolProps("star")} size={size} tintColor={c.mutedForeground} style={{ width: size, height: size }} />
        ))}
      </Pressable>
    );
  }
  return (
    <View className="flex-row flex-wrap items-center gap-item">
      <RatingInput value={value} onChange={onChange} accessibilityLabel={label} size={size} describe={(n) => (n ? `${n} of 5 stars, ${starWords[n] ?? ""}` : "Not rated")} />
      {value ? <Text className="text-[15px] font-semibold leading-[20px] text-primary">{starWords[value] ?? ""}</Text> : null}
    </View>
  );
}
