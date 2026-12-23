import { describe, expect, it } from "vitest";
import { PROFILE_PICTURE_MAX_BYTES, profilePictureProblem, profilePictureDimensions, prepareProfilePicture } from "@/lib/profile-picture";

describe("profile picture rules", () => {
  it("resizes large portrait phone photos without changing their proportions", () => {
    expect(profilePictureDimensions(3000, 4000)).toEqual({ width: 768, height: 1024 });
  });

  it("resizes landscape phone photos and does not enlarge small photos", () => {
    expect(profilePictureDimensions(4000, 3000)).toEqual({ width: 1024, height: 768 });
    expect(profilePictureDimensions(300, 200)).toEqual({ width: 300, height: 200 });
  });

  it("rejects invalid photo dimensions", () => {
    expect(() => profilePictureDimensions(0, 100)).toThrow(/could not be opened/);
  });

  it("rejects source photos above the phone-upload allowance", async () => {
    await expect(prepareProfilePicture({ size: 20 * 1024 * 1024 + 1 } as File)).rejects.toThrow(/smaller than 20 MB/);
  });
  it("accepts a supported image at the bucket's size limit", () => {
    expect(profilePictureProblem({ type: "image/webp", size: PROFILE_PICTURE_MAX_BYTES })).toBeNull();
  });

  it("rejects an unsupported image type", () => {
    expect(profilePictureProblem({ type: "image/gif", size: 1000 })).toMatch(/JPG, PNG or WebP/);
  });

  it("rejects an image over 2 MB", () => {
    expect(profilePictureProblem({ type: "image/png", size: PROFILE_PICTURE_MAX_BYTES + 1 })).toMatch(/smaller than 2 MB/);
  });

  it("rejects an empty file", () => {
    expect(profilePictureProblem({ type: "image/jpeg", size: 0 })).toMatch(/empty/);
  });
});
