import { router } from "expo-router";

/** Back to where the person came from; a screen opened directly lands on Me instead of having nowhere to go. */
export function leave() {
  if (router.canGoBack()) router.back();
  else router.replace("/me");
}
