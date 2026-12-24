// Explicit aliases only: never guess that another list's suffix is disposable.
const oldSpySlug = "best-spy-games-mxt1u9e8";
const cleanSpySlug = "best-spy-games";

/** Addresses of renamed lists. The list is saved under its new address, so the
 *  old one only needs a permanent redirect. */
const renamed: Record<string, string> = {
  "best-games-for-when-you-are-emotionally-attached-to-a-fictional-dog": "best-games-where-you-will-get-too-attached-to-the-dog",
};

export function canonicalArticleSlug(slug: string): string {
  return slug === oldSpySlug ? cleanSpySlug : (renamed[slug] ?? slug);
}

export function legacyArticleSlug(slug: string): string | undefined {
  return slug === cleanSpySlug ? oldSpySlug : undefined;
}
