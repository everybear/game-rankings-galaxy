import { useSyncExternalStore } from "react";

import type { GetFriendStreamOutput, GetMeOutput, GetMyListOutput, ListFriendsOutput } from "@/lib/api.gen";
import type { Game } from "@/lib/types";

/**
 * Sample-data mode for store screenshots: a link with `lovable-sample-data=1` turns it on and
 * `lovable-sample-data=0` turns it off. While on, the account screens show a made-up member in
 * place of the signed-in account. Held in memory only, so a restart turns it off; writes, the
 * database and the app without the link stay as they are.
 */
let on = false;
const listeners = new Set<() => void>();

export function setSampleData(value: boolean) {
  if (on === value) return;
  on = value;
  listeners.forEach((listener) => listener());
}

export function sampleDataOn() {
  return on;
}

export function useSampleData() {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    sampleDataOn,
    sampleDataOn,
  );
}

/** Real catalog games; the member who "owns" them below is invented. */
const games: Record<string, Game> = {
  "Hades II": {
    "id": "54b09564-1b85-47d8-b897-87ce7107e6cd",
    "slug": "hades-ii",
    "title": "Hades II",
    "genres": [
      "Indie",
      "Action",
      "Roguelike",
      "Roguelite"
    ],
    "releaseYear": null,
    "summary": "Supergiant does it again with a sharper, deeper roguelike.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/1145350/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/1145350/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/1145350/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Stardew Valley": {
    "id": "a0499974-fa57-458e-8a39-b591c717b482",
    "slug": "stardew-valley",
    "title": "Stardew Valley",
    "genres": [
      "Co-op",
      "Farming Sim",
      "Life Sim",
      "Relaxing"
    ],
    "releaseYear": 2016,
    "summary": "Make a home, grow a farm and get to know a small-town community.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/413150/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/413150/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/413150/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Hollow Knight": {
    "id": "8f647afc-7ae6-41d1-95bb-0f266b9cfa63",
    "slug": "hollow-knight",
    "title": "Hollow Knight",
    "genres": [
      "Indie",
      "Metroidvania",
      "Platformer",
      "Souls-like"
    ],
    "releaseYear": 2017,
    "summary": "Explore a sprawling underground kingdom in a challenging action adventure.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/367520/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/367520/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/367520/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Deep Rock Galactic": {
    "id": "540fb6ce-b22b-450a-bab7-794b1cbf76e7",
    "slug": "deep-rock-galactic",
    "title": "Deep Rock Galactic",
    "genres": [
      "Co-op",
      "FPS",
      "Shooter",
      "Exploration"
    ],
    "releaseYear": null,
    "summary": "Classes and missions with destructible terrain.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/548430/library_600x900.jpg",
    "wide": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/548430/9de0aefcb4b03e71147d8b0b8c0085944fa4a27c/header_alt_assets_29.jpg?t=1797509141",
    "storeUrl": "https://store.steampowered.com/app/548430/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Celeste": {
    "id": "d74eb330-5a20-4f72-97f4-0225dfcc9a5a",
    "slug": "celeste",
    "title": "Celeste",
    "genres": [
      "Indie",
      "Precision Platformer",
      "Platformer",
      "2D Platformer"
    ],
    "releaseYear": 2018,
    "summary": "A precision platformer about climbing a mountain, one attempt at a time.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/504230/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/504230/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/504230/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Disco Elysium": {
    "id": "225b03b0-cecb-4bb5-84fd-1503cdf6f833",
    "slug": "disco-elysium",
    "title": "Disco Elysium",
    "genres": [
      "RPG",
      "Story Rich",
      "Choices Matter",
      "Detective"
    ],
    "releaseYear": 2019,
    "summary": "An investigation-driven role-playing game about choices and identity.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/632470/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/632470/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/632470/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Outer Wilds": {
    "id": "855a4bed-df02-4f97-a99e-524c9c10470d",
    "slug": "outer-wilds",
    "title": "Outer Wilds",
    "genres": [
      "Adventure",
      "Exploration",
      "Mystery",
      "Story Rich"
    ],
    "releaseYear": 2019,
    "summary": "Follow your curiosity through a small solar system caught in a time loop.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/753640/library_600x900.jpg",
    "wide": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/753640/079ae4a7ff4b5875adc5c63c4c0b84e5a3e6966b/header.jpg?t=1785424341",
    "storeUrl": "https://store.steampowered.com/app/753640/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Balatro": {
    "id": "3273eefa-2604-4313-afec-a12aa5158a53",
    "slug": "balatro",
    "title": "Balatro",
    "genres": [
      "Card Game",
      "Roguelike",
      "Roguelike Deckbuilder",
      "Deckbuilding"
    ],
    "releaseYear": null,
    "summary": "Poker meets roguelike; you will lose your weekend.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/2379780/library_600x900.jpg",
    "wide": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2379780/7a85430784e4d613cdb0547414d8cf16ffa45747/header.jpg?t=1790693638",
    "storeUrl": "https://store.steampowered.com/app/2379780/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Slay the Spire": {
    "id": "5226c36a-e107-40aa-936a-b0471416aa84",
    "slug": "slay-the-spire",
    "title": "Slay the Spire",
    "genres": [
      "Card Game",
      "Roguelike Deckbuilder",
      "Card Battler",
      "Roguelike"
    ],
    "releaseYear": null,
    "summary": "Still the one to beat.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/646570/library_600x900.jpg",
    "wide": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/646570/header.jpg?t=1774015376",
    "storeUrl": "https://store.steampowered.com/app/646570/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Baldur's Gate 3": {
    "id": "3548900a-e0ae-4cfb-9b0f-9a82ffb2ce84",
    "slug": "baldurs-gate-3",
    "title": "Baldur's Gate 3",
    "genres": [
      "RPG",
      "Choices Matter",
      "Story Rich",
      "CRPG"
    ],
    "releaseYear": 2023,
    "summary": "A party-based role-playing adventure where your choices shape the journey.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/1086940/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/1086940/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/1086940/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "A Short Hike": {
    "id": "e88a70f0-318a-451f-9b43-b79c5b99d9f2",
    "slug": "a-short-hike",
    "title": "A Short Hike",
    "genres": [
      "Cozy",
      "Exploration",
      "Relaxing",
      "Indie"
    ],
    "releaseYear": null,
    "summary": "Climb a mountain at your own pace.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/1055540/library_600x900.jpg",
    "wide": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1055540/header.jpg?t=1797389488",
    "storeUrl": "https://store.steampowered.com/app/1055540/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Unpacking": {
    "id": "7bdb0546-555e-48b5-9728-338965254091",
    "slug": "unpacking",
    "title": "Unpacking",
    "genres": [
      "Cozy",
      "Relaxing",
      "Casual",
      "Puzzle"
    ],
    "releaseYear": null,
    "summary": "Unpack boxes room by room and piece together a life without a single line of dialogue.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/1135690/library_600x900.jpg",
    "wide": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1135690/header.jpg?t=1789426289",
    "storeUrl": "https://store.steampowered.com/app/1135690/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Spiritfarer": {
    "id": "fad2684c-b9a0-4d85-b242-b69f10f53bcb",
    "slug": "spiritfarer",
    "title": "Spiritfarer",
    "genres": [
      "Adventure",
      "Story Rich",
      "Indie",
      "Management"
    ],
    "releaseYear": null,
    "summary": "Ferry spirits and say goodbye.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/972660/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/972660/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/972660/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Valheim": {
    "id": "1c82620d-ff68-4b84-b799-c288a07e9087",
    "slug": "valheim",
    "title": "Valheim",
    "genres": [
      "Survival",
      "Open World Survival Craft",
      "Open World",
      "Building"
    ],
    "releaseYear": null,
    "summary": "Viking survival done right.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/892970/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/892970/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/892970/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "It Takes Two": {
    "id": "f2693523-bf0f-4a26-883c-a9e071a0e01d",
    "slug": "it-takes-two",
    "title": "It Takes Two",
    "genres": [
      "Co-op",
      "Puzzle",
      "Adventure",
      "Story Rich"
    ],
    "releaseYear": 2021,
    "summary": "A two-player adventure built around teamwork and changing challenges.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/1426210/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/1426210/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/1426210/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Dead Cells": {
    "id": "430aed85-69c1-4f49-ac8f-69697154cf67",
    "slug": "dead-cells",
    "title": "Dead Cells",
    "genres": [
      "Roguelike",
      "Adventure",
      "Metroidvania",
      "Action Roguelike"
    ],
    "releaseYear": null,
    "summary": "Fluid combat and a castle that rearranges itself every attempt.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/588650/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/588650/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/588650/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Vampire Survivors": {
    "id": "563ed18f-65fd-47df-9271-1a1a4e1486ce",
    "slug": "vampire-survivors",
    "title": "Vampire Survivors",
    "genres": [
      "Action Roguelike",
      "Bullet Hell",
      "Roguelite",
      "Indie"
    ],
    "releaseYear": null,
    "summary": "Simpler, with the same build hunger.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/1794680/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/1794680/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/1794680/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  },
  "Dave the Diver": {
    "id": "aec49337-6ead-489f-bca8-79c4da3226ad",
    "slug": "dave-the-diver",
    "title": "Dave the Diver",
    "genres": [
      "Adventure",
      "Management",
      "Casual",
      "Relaxing"
    ],
    "releaseYear": null,
    "summary": "Dive by day, run a sushi bar by night.",
    "cover": "https://cdn.akamai.steamstatic.com/steam/apps/1868140/library_600x900.jpg",
    "wide": "https://cdn.akamai.steamstatic.com/steam/apps/1868140/header.jpg",
    "storeUrl": "https://store.steampowered.com/app/1868140/",
    "storeLabel": "Get it on Steam",
    "affiliate": false,
    "platforms": ["PC"]
  }
};

const pick = (...titles: string[]) => titles.map((title) => games[title]).filter((game): game is Game => Boolean(game));

const lists = [
  { id: "sample-cozy", title: "Cozy nights in", isPublic: true, games: pick("Stardew Valley", "A Short Hike", "Unpacking", "Spiritfarer", "Dave the Diver", "Celeste") },
  { id: "sample-roguelikes", title: "Roguelikes I can't quit", isPublic: true, games: pick("Hades II", "Balatro", "Slay the Spire", "Dead Cells", "Vampire Survivors") },
  { id: "sample-coop", title: "Co-op with the crew", isPublic: false, games: pick("Deep Rock Galactic", "Valheim", "It Takes Two", "Baldur's Gate 3") },
];

const favorites = pick("Hades II", "Hollow Knight", "Outer Wilds", "Disco Elysium", "Stardew Valley", "Balatro", "Baldur's Gate 3");

export const sampleAccount = {
  userId: "sample-member",
  email: "riley@example.com",
  favoriteGameIds: new Set(favorites.map((game) => game.id)) as ReadonlySet<string>,
  me: {
    username: "pixelriley",
    bio: "",
    favoriteGames: favorites,
    favoriteLists: [],
    suggestionNotices: [],
    friendRequests: 0,
    achievements: [],
    lists: lists.map((list) => ({
      id: list.id,
      title: list.title,
      isPublic: list.isPublic,
      gameCount: list.games.length,
      covers: list.games.slice(0, 3).map((game) => game.cover).filter((cover): cover is string => Boolean(cover)),
    })),
  } as GetMeOutput,
};

/** The made-up member's list with this id, or null when the id is a real list. */
export function sampleMyList(id: string): GetMyListOutput | null {
  const list = lists.find((entry) => entry.id === id);
  if (!list) return null;
  return { id: list.id, title: list.title, isPublic: list.isPublic, gameCount: list.games.length, description: "", games: list.games, nextOffset: null };
}

const member = (n: number, username: string) => ({ userId: `00000000-0000-4000-8000-00000000000${n}`, username });
const novabyte = member(1, "novabyte");
const questmoss = member(2, "questmoss");
const lanternfox = member(3, "lanternfox");

/** The made-up member's friends: all invented gamers. */
export const sampleFriends: ListFriendsOutput = { requests: [member(4, "tidepixel")], friends: [novabyte, questmoss, lanternfox], sent: [], blocked: [] };

const update = (n: number, who: typeof novabyte, at: string, rest: Pick<GetFriendStreamOutput["items"][number], "kind" | "title"> & Partial<GetFriendStreamOutput["items"][number]>) => ({
  key: `sample-${n}`, at, userId: who.userId, username: who.username, refId: `00000000-0000-4000-8000-0000000001${10 + n}`,
  gameSlug: null, rating: null, body: "", gameCount: null, commentCount: 0, ...rest,
});

/** What those invented friends "shared": real catalog games, made-up words. */
export const sampleStream: GetFriendStreamOutput = {
  items: [
    update(1, novabyte, "2026-11-14T18:20:00Z", { kind: "rating", title: "Hades II", gameSlug: "hades-ii", rating: 5, body: "One more run turned into six. The new weapons change everything.", commentCount: 3 }),
    update(2, questmoss, "2026-11-13T09:05:00Z", { kind: "list", title: "Rainy day comfort games", gameCount: 8, commentCount: 2 }),
    update(3, lanternfox, "2026-11-12T21:40:00Z", { kind: "favorite", title: "Outer Wilds", gameSlug: "outer-wilds" }),
    update(4, questmoss, "2026-11-11T16:10:00Z", { kind: "rating", title: "Stardew Valley", gameSlug: "stardew-valley", rating: 4, body: "Still the coziest farm around.", commentCount: 1 }),
  ],
};
