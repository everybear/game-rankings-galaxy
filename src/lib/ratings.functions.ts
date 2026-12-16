import { createServerFn } from "@tanstack/react-start";
import { quickRatingSchema } from "./rating-rules";
import { saveQuickRating } from "./ratings.server";

export const rateEntry = createServerFn({ method: "POST" })
  .inputValidator((d) => quickRatingSchema.parse(d))
  .handler(async ({ data }) => saveQuickRating(data));
