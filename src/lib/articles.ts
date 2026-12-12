export type Author = { id: string; name: string; role: string; bio: string };

export const authors: Author[] = [
  { id: "maya", name: "Maya Okafor", role: "Editor-in-Chief", bio: "Has 600 hours in one RPG and no regrets." },
  { id: "leo", name: "Leo Brandt", role: "Senior Editor", bio: "Shooter specialist and speedrun apologist." },
  { id: "sana", name: "Sana Ruiz", role: "Staff Writer", bio: "Indie hunter. Will review anything with pixel art." },
  { id: "jonah", name: "Jonah Kim", role: "Staff Writer", bio: "Horror games at 2am, co-op games at 2pm." },
];

export type RankedGame = { title: string; platforms: string; blurb: string };

export type Article = {
  slug: string;
  title: string;
  dek: string;
  category: string;
  authorId: string;
  date: string;
  image: string;
  entries: RankedGame[];
};

export const articles: Article[] = [
  {
    slug: "best-rpgs-of-all-time",
    title: "The 10 Best RPGs of All Time",
    dek: "Sprawling worlds, unforgettable parties, and the stories we still talk about.",
    category: "RPG",
    authorId: "maya",
    date: "2026-12-10",
    image: "/__l5e/assets-v1/ef4d844f-90d5-488e-baab-27eca1ce76d9/rpg.jpg",
    entries: [
      { title: "The Witcher 3: Wild Hunt", platforms: "PC, PS5, Xbox, Switch", blurb: "The benchmark for side quests that feel like main stories." },
      { title: "Elden Ring", platforms: "PC, PS5, Xbox", blurb: "An open world that rewards curiosity with genuine awe." },
      { title: "Baldur's Gate 3", platforms: "PC, PS5, Xbox", blurb: "Tabletop freedom brought to life with absurd depth." },
      { title: "Chrono Trigger", platforms: "SNES, PC, Mobile", blurb: "Still the gold standard for time-travel storytelling." },
      { title: "Mass Effect Legendary Edition", platforms: "PC, PS4, Xbox", blurb: "A trilogy where your choices genuinely stick." },
    ],
  },
  {
    slug: "best-indie-games-2026",
    title: "12 Indie Games You Can't Miss This Year",
    dek: "Small teams, big ideas. Our favorite indies of 2026 so far.",
    category: "Indie",
    authorId: "sana",
    date: "2026-12-08",
    image: "/__l5e/assets-v1/27623e2a-87f8-481d-9935-9af3256a619d/indie.jpg",
    entries: [
      { title: "Hades II", platforms: "PC, Switch", blurb: "Supergiant does it again with a sharper, deeper roguelike." },
      { title: "Hollow Knight: Silksong", platforms: "PC, Switch, PS5, Xbox", blurb: "Worth every year of the wait." },
      { title: "Balatro", platforms: "PC, Switch, Mobile", blurb: "Poker meets roguelike; you will lose your weekend." },
      { title: "Animal Well", platforms: "PC, PS5, Switch", blurb: "A puzzle box hiding secrets inside secrets." },
    ],
  },
  {
    slug: "scariest-horror-games",
    title: "The 8 Scariest Horror Games to Play With the Lights Off",
    dek: "Ranked by how many times we had to pause and take a breath.",
    category: "Horror",
    authorId: "jonah",
    date: "2026-12-05",
    image: "/__l5e/assets-v1/cba7705d-2528-48c0-b106-9033278700c0/horror.jpg",
    entries: [
      { title: "Resident Evil 4 (2023)", platforms: "PC, PS5, Xbox", blurb: "A remake that improves on a legend." },
      { title: "Silent Hill 2 (2024)", platforms: "PC, PS5", blurb: "Psychological dread that lingers for days." },
      { title: "Alien: Isolation", platforms: "PC, PS4, Xbox, Switch", blurb: "One alien. No escape. Perfect tension." },
      { title: "Amnesia: The Bunker", platforms: "PC, PS4, Xbox", blurb: "Run, hide, and ration every match." },
    ],
  },
  {
    slug: "best-couch-coop-games",
    title: "The Best Couch Co-op Games for Game Night",
    dek: "Grab a friend, grab a controller. These are the ones that never get old.",
    category: "Co-op",
    authorId: "leo",
    date: "2026-12-01",
    image: "/__l5e/assets-v1/d1723dcb-803f-40cc-bad1-ca7a12982db4/coop.jpg",
    entries: [
      { title: "It Takes Two", platforms: "PC, PS5, Xbox, Switch", blurb: "Every level is a new game. Pure joy for two." },
      { title: "Overcooked! 2", platforms: "All platforms", blurb: "Friendships will be tested. Kitchens will burn." },
      { title: "Split Fiction", platforms: "PC, PS5, Xbox", blurb: "A wild genre-hopping follow-up from Hazelight." },
      { title: "Mario Kart 8 Deluxe", platforms: "Switch", blurb: "The forever party game." },
    ],
  },
];

export const heroImage = "/__l5e/assets-v1/f1e72858-a837-404f-8392-54a049cc674f/hero.jpg";

export function getAuthor(id: string): Author | undefined {
  return authors.find((a) => a.id === id);
}

export function formatDate(d: string): string {
  return new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
