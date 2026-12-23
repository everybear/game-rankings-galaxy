import { Text, View } from "react-native";

import { Art, WIDE } from "@/components/Art";
import { HeartButton } from "@/components/HeartButton";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { radius } from "@/lib/theme";
import type { ListCard } from "@/lib/types";

/** A best-of list led by its top game's artwork. */
export function ListCardRow({ list }: { list: ListCard }) {
  return (
    <View className="mb-group px-margin">
      <ZoomLink href={{ pathname: "/list/[slug]", params: { slug: list.slug } }} accessibilityLabel={`${list.title}, ${list.gameCount} games`}>
        <Art uri={list.image} ratio={WIDE} radius={radius.card} />
        <View className="mt-item flex-row items-baseline justify-between gap-item">
          <Text numberOfLines={1} className="flex-1 text-[13px] font-semibold uppercase leading-[18px] tracking-widest text-primary">
            {list.category}
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">{list.gameCount} games</Text>
        </View>
        <Text className="mt-inline font-display text-[22px] uppercase leading-[28px] text-foreground">{list.title}</Text>
      </ZoomLink>
      <View className="absolute right-margin top-0">
        <HeartButton kind="list" id={list.id} name={list.title} />
      </View>
    </View>
  );
}
