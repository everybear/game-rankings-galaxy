import { Text, View } from "react-native";

import { Art, TALL } from "@/components/Art";
import { HeartButton } from "@/components/HeartButton";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { useCoverZoom } from "@/lib/cover-zoom";
import { radius } from "@/lib/theme";
import type { Game } from "@/lib/types";

/** A game as its own cover, with its name and genres beneath and a heart on the corner. */
export function GameTile({ game, width, showGenres = true }: { game: Game; width: number; showGenres?: boolean }) {
  const fit = useCoverZoom(game.id);
  return (
    <View style={{ width }}>
      <ZoomLink href={{ pathname: "/game/[slug]", params: { slug: game.slug } }} accessibilityLabel={game.title}>
        <Art uri={game.cover} fallback={game.wide} ratio={TALL} radius={radius.control} zoom={fit?.zoom} focus={fit?.focus} />
        <Text numberOfLines={2} className="mt-stack text-[15px] font-semibold leading-[20px] text-foreground">
          {game.title}
        </Text>
        {showGenres && (game.genres.length || game.platforms?.length) ? (
          <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">
            {game.genres.length ? game.genres.slice(0, 2).join(", ") : (game.platforms ?? []).slice(0, 2).join(", ")}
          </Text>
        ) : null}
      </ZoomLink>
      <View className="absolute right-0 top-0">
        <HeartButton kind="game" id={game.id} name={game.title} />
      </View>
    </View>
  );
}
