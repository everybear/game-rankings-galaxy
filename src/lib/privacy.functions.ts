import { createServerFn } from "@tanstack/react-start";
import { privacyRequestSchema } from "./privacy-rules";
import { savePrivacyRequest } from "./privacy.server";

export const sendPrivacyRequest = createServerFn({ method: "POST" })
  .inputValidator((d) => privacyRequestSchema.parse(d))
  .handler(async ({ data }) => savePrivacyRequest(data));
