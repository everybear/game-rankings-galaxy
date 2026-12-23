import type { GetMeOutput, ListBestOfListsOutput, ListGamesOutput } from "@/lib/api.gen";

export type Game = ListGamesOutput["games"][number];
export type ListCard = ListBestOfListsOutput["lists"][number];
export type MyList = GetMeOutput["lists"][number];
