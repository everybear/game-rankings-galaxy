import { useSyncExternalStore } from "react";

// Dead Eye covers the whole window, but Santa has to stay on top of it. The Lists screen draws the haze behind him;
// this tells the app's root to draw the rest, over the bottom bar, which sits outside that screen.
type State = { on: boolean; height: number };
let state: State = { on: false, height: 0 };
const listeners = new Set<() => void>();

export function setDeadEye(on: boolean, height: number) {
  if (state.on === on && state.height === height) return;
  state = { on, height };
  for (const notify of listeners) notify();
}

export function useDeadEye(): State {
  return useSyncExternalStore((notify) => { listeners.add(notify); return () => { listeners.delete(notify); }; }, () => state, () => state);
}

/** How strong the deep-orange wash is over the recolored page. */
export const DEAD_EYE_WASH = 0.4;
export const DEAD_EYE_MS = 250;
