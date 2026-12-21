import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ titleRead: vi.fn(), read: vi.fn(), insert: vi.fn(), update: vi.fn(), eq: vi.fn(), insertResult: vi.fn(), updateResult: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: () => ({
    select: () => ({ or: () => ({ order: () => ({ range: mocks.read }) }), ilike: () => ({ order: () => ({ limit: mocks.titleRead }) }) }),
    insert: (payload: unknown) => {
      mocks.insert(payload);
      return { select: () => ({ maybeSingle: () => mocks.insertResult() }) };
    },
    update: (payload: unknown) => {
      mocks.update(payload);
      const chain = { eq: (...args: unknown[]) => { mocks.eq(...args); return chain; }, select: () => ({ maybeSingle: () => mocks.updateResult() }) };
      return chain;
    },
  }),
} }));
import { confirmSameName, createList, findListWithTitle } from "@/lib/list-creation";
import { slugify } from "@/lib/articles";

const permissions = { isWriter: true, canPublish: true, canManageTeam: false };
const draft = { title: "Best Spy Games", entries: [], reviews: {}, published: false, published_at: null, updated_at: "2026-12-18T14:00:00Z" };
const existing = { id: "original-list", title: "Best Spy Games", slug: "best-spy-games", published: true, published_at: "2026-12-17T00:00:00Z", updated_at: "2026-12-18T13:00:00Z" };
const confirm = vi.fn();
beforeEach(() => {
  vi.resetAllMocks();
  mocks.read.mockResolvedValue({ data: [], error: null });
  mocks.titleRead.mockResolvedValue({ data: [], error: null });
  mocks.insertResult.mockResolvedValue({ data: { id: "new-list" }, error: null });
  mocks.updateResult.mockResolvedValue({ data: { id: existing.id }, error: null });
  confirm.mockReturnValue(true);
});

describe("clean URLs and confirmed replacement", () => {
  it("creates new lists using the title alone without a suffix", async () => {
    expect(await createList(draft, "writer", permissions, confirm)).toBe("saved");
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ slug: "best-spy-games", author_id: "writer" }));
    expect(confirm).not.toHaveBeenCalled();
  });
  it("normalizes accents and never leaves a trailing hyphen after truncation", () => {
    expect(slugify("  Best Café Games!  ")).toBe("best-cafe-games");
    expect(slugify(`${"a".repeat(79)} b`)).toBe("a".repeat(79));
  });
  it("requires confirmation and cancels without changing either list", async () => {
    mocks.read.mockResolvedValueOnce({ data: [existing], error: null });
    confirm.mockReturnValue(false);
    expect(await createList(draft, "writer", permissions, confirm)).toBe("canceled");
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("Replace its content"));
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("replaces the confirmed list in place, preserving its URL, publication and author", async () => {
    mocks.read.mockResolvedValueOnce({ data: [existing], error: null });
    expect(await createList(draft, "writer", permissions, confirm)).toBe("saved");
    expect(mocks.eq).toHaveBeenCalledWith("id", existing.id);
    expect(mocks.eq).toHaveBeenCalledWith("updated_at", existing.updated_at);
    expect(mocks.update).toHaveBeenCalledWith({ ...draft, published: true, published_at: existing.published_at });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("recognizes old suffixed list URLs but not different longer titles", async () => {
    mocks.read.mockResolvedValueOnce({ data: [
      { ...existing, title: "Best Spy Games for PC", slug: "best-spy-games-for-pc" },
      { ...existing, slug: "best-spy-games-mxt1u9e8" },
    ], error: null });
    confirm.mockReturnValue(false);
    expect(await createList(draft, "writer", permissions, confirm)).toBe("canceled");
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("/articles/best-spy-games-mxt1u9e8"));
  });
  it("asks for confirmation even if another writer claims the URL during saving", async () => {
    mocks.insertResult.mockResolvedValue({ data: null, error: { code: "23505" } });
    mocks.read.mockResolvedValueOnce({ data: [], error: null }).mockResolvedValueOnce({ data: [existing], error: null });
    confirm.mockReturnValue(false);
    expect(await createList(draft, "writer", permissions, confirm)).toBe("canceled");
    expect(confirm).toHaveBeenCalledOnce();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("does not let a writer without publishing permission replace published content", async () => {
    mocks.read.mockResolvedValueOnce({ data: [existing], error: null });
    await expect(createList(draft, "writer", { ...permissions, canPublish: false }, confirm)).rejects.toThrow("publishing permission");
    expect(confirm).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("refuses replacement if the list changed during confirmation", async () => {
    mocks.read.mockResolvedValueOnce({ data: [existing], error: null });
    mocks.updateResult.mockResolvedValue({ data: null, error: null });
    await expect(createList(draft, "writer", permissions, confirm)).rejects.toThrow("while you were confirming");
  });
  it("does not save when the duplicate check fails", async () => {
    mocks.read.mockResolvedValue({ data: null, error: { message: "Offline" } });
    await expect(createList(draft, "writer", permissions, confirm)).rejects.toThrow("Nothing was saved");
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });
});

describe("immediate same-name warning in the title field", () => {
  it("finds a list with the same name, ignoring capitals and punctuation", async () => {
    mocks.read.mockResolvedValueOnce({ data: [existing], error: null });
    expect(await findListWithTitle("  best spy GAMES! ")).toMatchObject({ id: "original-list" });
  });
  it("does not warn about the list being edited itself", async () => {
    mocks.read.mockResolvedValueOnce({ data: [existing], error: null });
    expect(await findListWithTitle("Best Spy Games", "original-list")).toBeNull();
  });
  it("does not warn for a different title that only starts the same", async () => {
    mocks.read.mockResolvedValueOnce({ data: [{ ...existing, id: "other", title: "Best Spy Games on Switch", slug: "best-spy-games-on-switch" }], error: null });
    expect(await findListWithTitle("Best Spy Games")).toBeNull();
  });
  it("skips the check for a title with no letters or numbers", async () => {
    expect(await findListWithTitle("!!!")).toBeNull();
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it("lets an edited list take a name that only matches another list's URL", async () => {
    mocks.read.mockResolvedValueOnce({ data: [{ ...existing, id: "other", title: "The Best Spy Games Ever" }], error: null }).mockResolvedValueOnce({ data: [], error: null });
    expect(await findListWithTitle("Best Spy Games", "mine")).toBeNull();
  });
  it("finds a list with the same name stored under a different URL", async () => {
    mocks.titleRead.mockResolvedValueOnce({ data: [{ ...existing, id: "stealth", title: "The Best Stealth Games", slug: "best-stealth-games" }], error: null });
    expect(await findListWithTitle("the best stealth games")).toMatchObject({ id: "stealth" });
  });
});

describe("same-name confirmation reads the same for new and renamed lists", () => {
  const namesake = { ...existing, id: "older-list", title: "Best Spy Games", slug: "spy-games" };
  it("asks before creating a new list whose name another list has under a different URL", async () => {
    mocks.titleRead.mockResolvedValue({ data: [namesake], error: null });
    confirm.mockReturnValue(false);
    expect(await createList(draft, "writer", permissions, confirm)).toBe("canceled");
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("Another list is already named “Best Spy Games” at /articles/spy-games"));
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("creates that new list at its own URL once the writer confirms", async () => {
    mocks.titleRead.mockResolvedValue({ data: [namesake], error: null });
    expect(await createList(draft, "writer", permissions, confirm)).toBe("saved");
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ slug: "best-spy-games" }));
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("asks with the same question when an existing list is renamed to a taken name", async () => {
    mocks.read.mockResolvedValue({ data: [], error: null });
    mocks.read.mockResolvedValueOnce({ data: [existing], error: null });
    confirm.mockReturnValue(false);
    expect(await confirmSameName("best spy games!", "list-being-edited", confirm)).toBe(false);
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("Another list is already named “Best Spy Games” at /articles/best-spy-games"));
  });
  it("does not ask when no other list has the name, including the list's own", async () => {
    mocks.read.mockResolvedValue({ data: [], error: null });
    mocks.read.mockResolvedValueOnce({ data: [existing], error: null });
    expect(await confirmSameName("Best Spy Games", existing.id, confirm)).toBe(true);
    expect(await confirmSameName("A Brand New List", "list-being-edited", confirm)).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });
});
