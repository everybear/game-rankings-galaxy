import { useEffect, useState } from "react";

import { listCoverZooms } from "@/lib/api.gen";

export type CoverFit = { zoom: number; focus: number | null };

// One request for the whole app: the team sets a zoom on a few dozen games only.
let loaded: Promise<Record<string, CoverFit>> | null = null;
let known: Record<string, CoverFit> | null = null;

function load() {
  loaded ??= listCoverZooms()
    .then((answer) => {
      known = Object.fromEntries(answer.games.map((game) => [game.id, { zoom: game.zoom, focus: game.focus }]));
      return known;
    })
    .catch(() => {
      // Cards show their pictures whole until the next try.
      loaded = null;
      return {};
    });
  return loaded;
}

/** This game's card zoom, the same one the website uses; undefined shows its picture as it is. */
export function useCoverZoom(gameId: string | null | undefined): CoverFit | undefined {
  const [zooms, setZooms] = useState(known);
  useEffect(() => {
    if (known) return;
    let live = true;
    void load().then((all) => { if (live) setZooms(all); });
    return () => { live = false; };
  }, []);
  return gameId ? zooms?.[gameId] : undefined;
}
