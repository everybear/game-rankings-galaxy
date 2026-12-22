import { queryOptions } from "@tanstack/react-query";
import { getProfilePicture } from "./profile-picture.functions";

export const PROFILE_PICTURE_BUCKET = "profile-pictures";
export const PROFILE_PICTURE_MAX_BYTES = 2 * 1024 * 1024;
export const PROFILE_PICTURE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const PROFILE_PICTURE_ACCEPT = PROFILE_PICTURE_TYPES.join(",");

/** Browser-side checks match the private bucket's own limits. The storage service checks them again. */
export function profilePictureProblem(file: { size: number; type: string }): string | null {
  if (!PROFILE_PICTURE_TYPES.includes(file.type as (typeof PROFILE_PICTURE_TYPES)[number])) return "Choose a JPG, PNG or WebP image.";
  if (file.size <= 0) return "That image file is empty. Choose another one.";
  if (file.size > PROFILE_PICTURE_MAX_BYTES) return "Choose an image smaller than 2 MB.";
  return null;
}

/** A short-lived address for a public profile's picture, never direct access to the private bucket. */
export const profilePictureQuery = (username: string) => queryOptions({
  queryKey: ["community", "profile-picture", username.toLowerCase()],
  queryFn: async () => {
    const result = await getProfilePicture({ data: { username } });
    return result.url;
  },
  enabled: !!username,
  staleTime: 4 * 60 * 1000,
  gcTime: 5 * 60 * 1000,
});
