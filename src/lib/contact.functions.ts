import { createServerFn } from "@tanstack/react-start";
import { contactSchema } from "./contact";

export const sendContactMessage = createServerFn({ method: "POST" })
  .inputValidator((input) => contactSchema.parse(input))
  .handler(async ({ data }) => {
    const { saveContactMessage } = await import("./contact.server");
    return saveContactMessage(data);
  });