import { describe, expect, it } from "vitest";
import type { Article } from "@/lib/articles";
import { findTopic, topicLists, matchesTopicFilters, listPlayers, topicFilterOptions, genreTopics, matchesList, relatedGenres, suggestGenres, listGenres, genreSlug, canonicalTopicSlug } from "@/lib/topics";

const list = (title: string, category = "Other", published = true): Article => ({
  id: title, slug: title, title, category, published, dek: "", image_url: "", byline: "", published_at: null, updated_at: "",
  entries: [{ title: "Cozy Puzzle Co-op", blurb: "relaxing", platforms: "PC" }],
});
describe("genre discovery", () => {
  it("collects published winter and holiday lists without including unrelated cozy lists", () => {
    const articles = [list("Best Winter Games"), list("Best Christmas Co-op Games"), list("Best Snowboarding Games"), list("Best Frozen Survival Games"), list("Best Cozy Games", "Cozy"), list("Holiday Draft", "Other", false)];
    expect(topicLists(findTopic("winter-games")!, articles).map((article) => article.title)).toEqual(["Best Christmas Co-op Games", "Best Frozen Survival Games", "Best Snowboarding Games", "Best Winter Games"]);
  });
  it("links editorial neighbors without requiring shared games, excluding self, drafts and unrelated genres", () => {
    const articles = [list("RPG pick", "RPG"), list("Action pick", "Action RPG"), list("Story pick", "Adventure"), list("Hidden", "JRPG", false), list("Sport", "Sports")];
    articles.forEach((article) => { article.entries[0]!.title = article.title; });
    const related = relatedGenres(findTopic("genre-rpg", articles)!, articles);
    expect(related.map((topic) => topic.category)).toEqual(["action rpg", "adventure"]);
    expect(related.map((topic) => topic.count)).toEqual([1, 1]);
  });
  it("finds niche neighbors by unique shared games and counts all published lists", () => {
    const articles = [list("Deep dive", "Underwater"), list("A", "Exploration"), list("B", "Exploration"), list("C", "Survival"), list("Draft", "Exploration", false)];
    articles[3]!.entries[0]!.title = "Different game";
    const related = relatedGenres(findTopic("genre-underwater", articles)!, articles);
    expect(related.map((topic) => [topic.category, topic.count, topic.score])).toEqual([["exploration", 2, 10]]);
  });
  it("connects stealth action to action genres even when the games differ", () => {
    const articles = [list("Spy games", "Stealth Action"), list("Action games", "Action"), list("Shooters", "Shooter")];
    articles.forEach((article) => { article.entries[0]!.title = article.title; });
    expect(relatedGenres(findTopic("genre-stealth%20action", articles)!, articles).map((item) => item.category)).toEqual(["action", "shooter"]);
  });
  it("caps related genres at five with deterministic ties and never invents a neighbor", () => {
    const articles = [list("Base", "New category"), ...["G", "F", "E", "D", "C", "B"].map((category) => list(category, category))];
    const topic = findTopic("genre-new%20category", articles)!;
    expect(relatedGenres(topic, articles).map((item) => item.category)).toEqual(["b", "c", "d", "e", "f"]);
    articles.slice(1).forEach((article) => { article.entries[0]!.title = "Other"; });
    expect(relatedGenres(topic, articles)).toEqual([]);
  });
  it("provides a genre hub for every published category, including new categories", () => {
    const articles = [list("RPG pick", "RPG"), list("Another", " rpg "), list("New category", "Space / Flight"), list("Draft", "Secret", false)];
    const genres = genreTopics(articles);
    expect(genres.map((topic) => topic.category)).toEqual(["rpg", "space / flight"]);
    for (const topic of genres) {
      expect(findTopic(topic.slug, articles)).toEqual(topic);
      expect(topicLists(topic, articles).length).toBeGreaterThan(0);
    }
    expect(topicLists(genres[0]!, articles)).toHaveLength(2);
    expect(findTopic("genre-secret", articles)).toBeUndefined();
  });
  it("groups broader themes by genre and explicit titles, allowing overlap", () => {
    const articles = [list("Character stories", "Action RPG"), list("Quiet city", "Simulation"), list("Best Survival Games", "Other"), list("Runs", "Roguelike")];
    expect(topicLists(findTopic("rpg-story-games")!, articles)).toHaveLength(1);
    expect(topicLists(findTopic("strategy-building-games")!, articles)).toHaveLength(1);
    expect(topicLists(findTopic("horror-survival-games")!, articles)).toHaveLength(1);
    expect(topicLists(findTopic("action-roguelike-games")!, articles)).toHaveLength(2);
  });
  it("combines genre and search consistently across titles, genres and game names", () => {
    const article = list("Best Adventures", " RPG ");
    expect(matchesList(article, " cozy ", "rpg")).toBe(true);
    expect(matchesList(article, "adventure", "RPG")).toBe(true);
    expect(matchesList(article, "rpg", "rpg")).toBe(true);
    expect(matchesList(article, "cozy", "Horror")).toBe(false);
    expect(matchesList(article, "missing", "rpg")).toBe(false);
    expect(matchesList(article, "", "")).toBe(true);
    expect(matchesList({ ...article, published: false })).toBe(false);
  });
  it("groups cozy categories and peaceful themes without incidental game-name matches", () => {
    expect(topicLists(findTopic("cozy-games")!, [list("Games Like Stardew Valley", "Cozy"), list("Best Relaxing City Building Games"), list("Best Shooters")]).map(a => a.title)).toEqual(["Best Relaxing City Building Games", "Games Like Stardew Valley"]);
  });
  it("includes puzzle and escape-room lists", () => {
    expect(topicLists(findTopic("puzzle-games")!, [list("Best Escape Room Games"), list("Games Like Portal", "Puzzle"), list("Best Racing Games")])).toHaveLength(2);
  });
  it("recognizes co-op spellings and allows the same list in two themes", () => {
    const candidates = [list("Best Co-op Puzzle Games"), list("Best Coop Games"), list("Best Cooperative Games"), list("Games Like It Takes Two", "Co-op")];
    expect(topicLists(findTopic("co-op-games")!, candidates)).toHaveLength(4);
    expect(topicLists(findTopic("puzzle-games")!, candidates).map(a => a.title)).toEqual(["Best Co-op Puzzle Games"]);
  });
  it("never promotes unpublished lists and rejects unknown topics", () => {
    expect(topicLists(findTopic("cozy-games")!, [list("Best Cozy Games", "Cozy", false)])).toEqual([]);
    expect(findTopic("unknown")).toBeUndefined();
  });
  it("matches platform aliases from games rather than guessing from titles or all-platform claims", () => {
    const article = list("Best PC Cozy Games");
    article.entries[0]!.platforms = "PS5, Nintendo Switch, iPad";
    expect(matchesTopicFilters(article, { platform: "playstation" })).toBe(true);
    expect(matchesTopicFilters(article, { platform: "switch" })).toBe(true);
    expect(matchesTopicFilters(article, { platform: "mobile" })).toBe(true);
    expect(matchesTopicFilters(article, { platform: "pc" })).toBe(false);
    article.entries[0]!.platforms = "All platforms";
    expect(matchesTopicFilters(article, { platform: "pc" })).toBe(false);
  });
  it("combines all filters and clearing them restores the full hub", () => {
    const article = list("Best Two-Player Co-op Puzzle Games", "Puzzle");
    expect(matchesTopicFilters(article, { platform: "pc", genre: "Puzzle", players: "two" })).toBe(true);
    expect(matchesTopicFilters(article, { platform: "pc", genre: "Co-op", players: "two" })).toBe(false);
    expect(matchesTopicFilters(article, { platform: "switch", genre: "Puzzle", players: "two" })).toBe(false);
    expect(matchesTopicFilters(article, { platform: "pc", genre: "Puzzle", players: "solo" })).toBe(false);
    expect(matchesTopicFilters(article, {})).toBe(true);
    expect(matchesTopicFilters(article, { platform: "unknown" })).toBe(false);
  });
  it("uses explicit list-level player focus, without treating cozy or incidental game blurbs as solo", () => {
    expect(listPlayers(list("Best Cozy Games", "Cozy"))).toEqual([]);
    expect(listPlayers(list("Best Solo Puzzle Games"))).toEqual(["solo"]);
    expect(listPlayers(list("Best Co-op Games", "Co-op"))).toEqual(["multiplayer"]);
    const article = list("Games Like Left 4 Dead", "Co-op");
    article.dek = "Four players, one horde.";
    expect(listPlayers(article)).toEqual(["group"]);
    article.dek = "Story games built for exactly two players.";
    expect(listPlayers(article)).toEqual(["two"]);
    article.dek = "";
    article.entries[0]!.blurb = "Two players, two radios.";
    expect(listPlayers(article)).toEqual(["multiplayer"]);
  });
  it("only offers values found within the hub and keeps genres unique", () => {
    const options = topicFilterOptions([list("Best Two-Player Puzzle Games", "Puzzle"), list("Best Co-op Games", "Co-op"), list("More Puzzles", "Puzzle")]);
    expect(options.platforms.map((item) => item.value)).toEqual(["pc"]);
    expect(options.genres).toEqual(["Co-op", "Puzzle"]);
    expect(options.players.map((item) => item.value)).toEqual(["two", "multiplayer"]);
  });
  it("lets a list carry several genres and readers combine them", () => {
    const both = { ...list("Scream together", "Horror"), genres: ["Co-op", "horror "] };
    const horror = list("Alone in the dark", "Horror");
    const coop = list("Couch night", "Co-op");
    expect(listGenres(both)).toEqual(["horror", "co-op"]);
    const titles = (genres: string[], all: boolean) => [both, horror, coop].filter((a) => matchesList(a, "", genres, all)).map((a) => a.title);
    expect(titles(["Horror", "co-op"], true)).toEqual(["Scream together"]);
    expect(titles(["Horror", "co-op"], false)).toEqual(["Scream together", "Alone in the dark", "Couch night"]);
    expect(titles(["Co-op"], true)).toEqual(["Scream together", "Couch night"]);
    expect(titles([], true)).toHaveLength(3);
    expect(topicLists(findTopic("genre-co-op", [both, coop])!, [both, horror, coop]).map((a) => a.title)).toEqual(["Couch night", "Scream together"]);
    expect(matchesTopicFilters(both, { genre: "Co-op" })).toBe(true);
  });
  it("suggests genres named in the title, never ones already chosen or a game's name", () => {
    const known = ["Action", "Co-op", "Horror", "Puzzle", "RPG", "Roguelike", "Sci-Fi", "War", "General"];
    expect(suggestGenres("The Best Coop Horror Games", known, ["Horror"])).toEqual(["Co-op"]);
    expect(suggestGenres("Best Cooperative Puzzles and Roguelites", known)).toEqual(["Co-op", "Puzzle", "Roguelike"]);
    expect(suggestGenres("Best Science Fiction RPGs", known, ["rpg"])).toEqual(["Sci-Fi"]);
    expect(suggestGenres("Games Like God of War", known)).toEqual([]);
    expect(suggestGenres("Best Warhammer Games in General", known)).toEqual([]);
    expect(suggestGenres("", known)).toEqual([]);
  });

  it("gives genre hubs hyphenated addresses and maps the older encoded ones to them", () => {
    const articles = [list("Best Action RPGs", "Action RPG"), list("Best Co-op Games", "Co-op")];
    expect(genreTopics(articles).map((topic) => topic.slug)).toEqual(["genre-action-rpg", "genre-co-op"]);
    expect(genreSlug("Open World")).toBe("genre-open-world");
    for (const old of ["genre-action%20rpg", "genre-action%2520rpg", "genre-action rpg"]) {
      expect(canonicalTopicSlug(old)).toBe("genre-action-rpg");
      expect(findTopic(old, articles)?.slug).toBe("genre-action-rpg");
    }
    expect(canonicalTopicSlug("genre-co-op")).toBe("genre-co-op");
    expect(canonicalTopicSlug("cozy-games")).toBe("cozy-games");
  });
});
