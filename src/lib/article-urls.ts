// Explicit aliases only: never guess that another list's suffix is disposable.
const oldSpySlug = "best-spy-games-mxt1u9e8";
const cleanSpySlug = "best-spy-games";

export function canonicalArticleSlug(slug: string): string {
  return slug === oldSpySlug ? cleanSpySlug : slug;
}

export function legacyArticleSlug(slug: string): string | undefined {
  return slug === cleanSpySlug ? oldSpySlug : undefined;
}