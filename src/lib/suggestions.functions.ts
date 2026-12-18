import { createServerFn } from "@tanstack/react-start";
import { gameSuggestionSchema } from "./suggestion-rules";
import { saveGameSuggestion } from "./suggestions.server";

export const suggestGame = createServerFn({ method: "POST" })
  .inputValidator((d) => gameSuggestionSchema.parse(d))
  .handler(async ({ data }) => saveGameSuggestion(data));
