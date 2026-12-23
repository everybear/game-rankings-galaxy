/** Returns true during the winter snow months (December, January, February) in the visitor's local calendar. */
export function isSnowSeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  return month === 11 || month === 0 || month === 1;
}

/** Returns true throughout December every year in the visitor's local calendar. */
export function isChristmasHatSeason(date: Date = new Date()): boolean {
  return date.getMonth() === 11;
}

/** Santa visits December 20–27 inclusive every year in the visitor's local calendar. */
export function isSantaSeason(date: Date = new Date()): boolean {
  return date.getMonth() === 11 && date.getDate() >= 20 && date.getDate() <= 27;
}

/** The Christmas wishlist prompts run December 1–25 inclusive every year in the visitor's local calendar. */
export function isWishlistSeason(date: Date = new Date()): boolean {
  return date.getMonth() === 11 && date.getDate() <= 25;
}

/** The name a new Christmas wishlist starts with; an existing list with this name is reopened instead of duplicated. */
export const wishlistTitle = "My Christmas game wishlist";

export function isWishlist(title: string): boolean {
  return title.trim().toLowerCase() === wishlistTitle.toLowerCase();
}
