import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { palette } from "./theme";

// The one list of tabs: the phone layout and the Quick view layout both map over it.
export type AppTab = {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
};

export const tabs: AppTab[] = [
  { name: "index", title: "Lists", sf: { default: "list.star", selected: "list.star" }, md: "format_list_bulleted", web: "format_list_bulleted" },
  { name: "games", title: "Games", sf: { default: "gamecontroller", selected: "gamecontroller.fill" }, md: "sports_esports", web: "sports_esports" },
  { name: "search", title: "Search", sf: { default: "magnifyingglass", selected: "magnifyingglass" }, md: "search", web: "search" },
  { name: "me", title: "Me", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];

export const accent = palette.dark.primary;
/** A deep tint of the accent for Android's selected-tab pill. */
export const accentTint = "#27401a";
