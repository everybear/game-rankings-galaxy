import { describe, expect, it } from "vitest";
import { PROFILE_PICTURE_MAX_BYTES, profilePictureProblem } from "@/lib/profile-picture";

describe("profile picture rules", () => {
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
