import { queryOptions } from "@tanstack/react-query";
import { getProfilePicture } from "./profile-picture.functions";

export const PROFILE_PICTURE_BUCKET = "profile-pictures";
export const PROFILE_PICTURE_MAX_BYTES = 2 * 1024 * 1024;
export const PROFILE_PICTURE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const PROFILE_PICTURE_ACCEPT = "image/*";
export const PROFILE_PICTURE_SOURCE_MAX_BYTES = 20 * 1024 * 1024;

export function profilePictureDimensions(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error("That photo could not be opened. Choose another one.");
  const scale = Math.min(1, 1024 / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Called only from the upload event: resize on the device, never send the original phone photo. */
export async function prepareProfilePicture(file: File): Promise<File> {
  if (file.size <= 0) throw new Error("That image file is empty. Choose another one.");
  if (file.size > PROFILE_PICTURE_SOURCE_MAX_BYTES) throw new Error("Choose a photo smaller than 20 MB.");
  const type = file.type.toLowerCase();
  if (!(PROFILE_PICTURE_TYPES as readonly string[]).includes(type) && !["image/heic", "image/heif"].includes(type) && !(type === "" && /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name))) {
    throw new Error("Choose a JPG, PNG or WebP photo. HEIC photos work when your browser can open them.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Your browser could not open that photo. Save it as JPG or PNG and try again."));
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    const size = profilePictureDimensions(image.naturalWidth, image.naturalHeight);
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare that photo. Try another browser.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(image, 0, 0, size.width, size.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Your photo could not be prepared. Choose another one.")), "image/jpeg", 0.85));
    const prepared = new File([blob], "profile.jpg", { type: "image/jpeg" });
    const problem = profilePictureProblem(prepared);
    if (problem) throw new Error(problem);
    return prepared;
  } finally {
    URL.revokeObjectURL(url);
  }
}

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
