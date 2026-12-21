import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { slugify } from "@/lib/articles";
import { canonicalArticleSlug } from "@/lib/article-urls";
import { canChangeList, type TeamPermissions } from "@/lib/writer";

type Draft = Omit<Database["public"]["Tables"]["articles"]["Insert"], "slug" | "author_id" | "id" | "created_at">;
type ExistingList = Pick<Database["public"]["Tables"]["articles"]["Row"], "id" | "title" | "slug" | "updated_at" | "published" | "published_at">;

/** The list a title would collide with, if any; `exceptId` leaves out the list being edited. */
export async function findListWithTitle(title: string, exceptId?: string): Promise<ExistingList | null> {
  const slug = slugify(title);
  if (!slug) return null;
  return (await findExistingList(slug, exceptId)) ?? (await findNamesake(title, slug, exceptId));
}

// A list can carry this exact name under a different URL (older lists were shortened).
async function findNamesake(title: string, slug: string, exceptId?: string): Promise<ExistingList | null> {
  const { data, error } = await supabase.from("articles")
    .select("id, title, slug, updated_at, published, published_at")
    .ilike("title", title.trim().replace(/[\\%_]/g, "\\$&")).order("id").limit(20);
  if (error) throw new Error("Could not check for an existing list. Nothing was saved. Please try again.");
  return data?.find((row) => row.id !== exceptId && slugify(row.title) === slug) ?? null;
}

function sameNameQuestion(other: ExistingList) {
  return `Another list is already named “${other.title}” at /articles/${canonicalArticleSlug(other.slug)}. Save this one with the same name anyway? Readers would see two lists with this name. Choose Cancel to go back and change the title.`;
}

/** Before saving a list that keeps its own URL: asks first if another list already has this name. */
export async function confirmSameName(title: string, exceptId: string, confirm: (message: string) => boolean): Promise<boolean> {
  const other = await findListWithTitle(title, exceptId);
  return !other || confirm(sameNameQuestion(other));
}

// Also recognizes lists created by the older editor with timestamp-suffixed URLs.
async function findExistingList(slug: string, exceptId?: string): Promise<ExistingList | null> {
  let offset = 0;
  let match: ExistingList | null = null;
  while (true) {
    const { data, error } = await supabase.from("articles")
      .select("id, title, slug, updated_at, published, published_at")
      .or(`slug.eq.${slug},slug.like.${slug}-%`).order("id").range(offset, offset + 99);
    if (error) throw new Error("Could not check for an existing list. Nothing was saved. Please try again.");
    if (!data?.length) return match;
    for (const row of data) {
      if (row.id === exceptId) continue;
      // A list being renamed keeps its own URL, so only another list with the same name matters.
      if (!exceptId && row.slug === slug) return row;
      if (!match && slugify(row.title) === slug) match = row;
    }
    offset += data.length;
  }
}

/** Creates a clean URL, or replaces a confirmed, unchanged list without deleting its identity. */
export async function createList(
  draft: Draft,
  userId: string,
  permissions: TeamPermissions,
  confirmReplacement: (message: string) => boolean,
): Promise<"saved" | "canceled"> {
  const slug = slugify(draft.title);
  if (!slug) throw new Error("Enter a title containing letters or numbers to create a list URL.");
  if (!permissions.isWriter || (draft.published && !permissions.canPublish)) {
    throw new Error("You do not have permission to save this list.");
  }
  let existing = await findExistingList(slug);
  if (!existing) {
    const namesake = await findNamesake(draft.title, slug);
    if (namesake && !confirmReplacement(sameNameQuestion(namesake))) return "canceled";
    const { data, error } = await supabase.from("articles")
      .insert({ ...draft, slug, author_id: userId }).select("id").maybeSingle();
    if (!error && data) return "saved";
    // Another writer may have created this URL after our check. Never overwrite automatically.
    if (error?.code !== "23505") throw new Error("Could not save the list. Your edits are still here. Please try again.");
    existing = await findExistingList(slug);
    if (!existing) throw new Error("This URL already exists. Nothing was replaced. Please refresh and try again.");
  }
  if (!canChangeList(permissions, existing.published)) {
    throw new Error("This list already exists and is published. Only teammates with publishing permission can replace it. Nothing was saved.");
  }
  const status = existing.published ? " It will remain published." : "";
  if (!confirmReplacement(`“${existing.title}” already exists at /articles/${existing.slug}. Replace its content with this list? Its current games and reviews will be replaced.${status} Choose Cancel to keep the existing list and your unsaved edits.`)) {
    return "canceled";
  }
  const published = existing.published || !!draft.published;
  const { data, error } = await supabase.from("articles").update({
    ...draft,
    published,
    published_at: published ? (existing.published_at ?? draft.published_at ?? new Date().toISOString()) : null,
  }).eq("id", existing.id).eq("updated_at", existing.updated_at).select("id").maybeSingle();
  if (error) throw new Error("Could not replace the list. Your edits are still here. Please try again.");
  if (!data) throw new Error("Nothing was replaced: a teammate changed or removed this list while you were confirming. Check the latest list and save again to confirm its replacement.");
  return "saved";
}