import type { ReactNode } from "react";
import { Pressable, Text, View, type ViewStyle } from "react-native";

import { Button } from "@/components/ui/Button";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { cn } from "@/lib/utils";

/** A screen's name, set like a marquee. */
export function ScreenTitle({ children, className }: { children: string; className?: string }) {
  return (
    <Text accessibilityRole="header" className={cn("font-display text-[34px] uppercase leading-[42px] text-foreground", className)}>
      {children}
    </Text>
  );
}

export function SectionTitle({ children, className }: { children: string; className?: string }) {
  return (
    <Text accessibilityRole="header" className={cn("font-display text-[22px] uppercase leading-[28px] text-foreground", className)}>
      {children}
    </Text>
  );
}

export function Skeleton({ style, className }: { style?: ViewStyle; className?: string }) {
  return <View className={cn("rounded-control bg-muted", className)} style={style} />;
}

/** A failed load, in plain words, with a way to try again. */
export function LoadError({ what, error, onRetry }: { what: string; error?: unknown; onRetry: () => void }) {
  const offline = error instanceof BackendUnavailableError;
  return (
    <View className="items-start gap-item px-margin py-group">
      <Text className="text-[17px] leading-[24px] text-foreground">
        {offline ? "gameode can't be reached from here right now." : `${what} could not be loaded. Check your connection and try again.`}
      </Text>
      <Button variant="tinted" onPress={onRetry}>
        Try again
      </Button>
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn("min-h-[44px] items-center justify-center rounded-full px-inset active:opacity-80", selected ? "bg-primary" : "bg-secondary")}
    >
      <Text className={cn("text-[15px] font-semibold", selected ? "text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

/** A plain list row: the whole row is the target. */
export function Row({ title, detail, trailing, onPress, destructive }: { title: string; detail?: string; trailing?: ReactNode; onPress?: () => void; destructive?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={!onPress} onPress={onPress} className="min-h-[52px] flex-row items-center gap-item px-margin py-stack active:bg-secondary">
      <View className="flex-1">
        <Text className={cn("text-[17px] leading-[22px]", destructive ? "text-destructive" : "text-foreground")}>{title}</Text>
        {detail ? <Text className="text-[13px] leading-[18px] text-muted-foreground">{detail}</Text> : null}
      </View>
      {trailing}
    </Pressable>
  );
}
