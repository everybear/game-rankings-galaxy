import { createServerFn } from "@tanstack/react-start";
import { directoryRequestSchema } from "./directory-request-rules";
import { saveDirectoryRequest } from "./directory-requests.server";

export const requestDirectoryGame = createServerFn({ method: "POST" })
  .inputValidator((d) => directoryRequestSchema.parse(d))
  .handler(async ({ data }) => saveDirectoryRequest(data));
