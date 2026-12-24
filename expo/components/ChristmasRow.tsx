import { Text, View } from "react-native";

import { Art, WIDE } from "@/components/Art";
import { SectionTitle } from "@/components/Screen";
import { Shelf } from "@/components/ui/Shelf";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { listChristmasLists } from "@/lib/api.gen";
import { useSampleData } from "@/lib/sample-data";
import { isChristmasHatSeason } from "@/lib/seasonal";
import { radius } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

const CARD = 240;

/** The weird Christmas lists in a row of their own, all of December; nothing shows while it loads or when it cannot. */
export function ChristmasRow() {
  const sample = useSampleData();
  const season = !sample && isChristmasHatSeason();
  const row = useLoad(async () => (season ? listChristmasLists() : null), `christmas:${season}`);
  if (!season || !row.data?.lists.length) return null;
  return (
    <View className="mt-group gap-item">
      <SectionTitle className="px-margin">{row.data.heading}</SectionTitle>
      <Shelf
        data={row.data.lists}
        keyExtractor={(list) => list.id}
        itemWidth={CARD}
        accessibilityLabel={row.data.heading}
        renderItem={(list) => (
          <ZoomLink href={{ pathname: "/list/[slug]", params: { slug: list.slug } }} accessibilityLabel={`${list.title}, ${list.gameCount} games`}>
            <View style={{ width: CARD }}>
              <Art uri={list.image} ratio={WIDE} radius={radius.card} />
              <Text numberOfLines={3} className="mt-stack font-display text-[17px] uppercase leading-[22px] text-foreground">
                {list.title}
              </Text>
            </View>
          </ZoomLink>
        )}
      />
    </View>
  );
}
