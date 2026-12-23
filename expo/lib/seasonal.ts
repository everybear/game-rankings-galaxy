/** The Christmas wishlist prompt runs December 1–25 inclusive every year in the phone's local calendar, as on the website. */
export function isWishlistSeason(date: Date = new Date()): boolean {
  return date.getMonth() === 11 && date.getDate() <= 25;
}

/** The name a new Christmas wishlist starts with; a list already called this is reopened instead of duplicated. */
export const wishlistTitle = "My Christmas game wishlist";

export function isWishlist(title: string): boolean {
  return title.trim().toLowerCase() === wishlistTitle.toLowerCase();
}
