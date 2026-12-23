/** The Christmas wishlist elements run November 25 through December 27 inclusive every year in the phone's local calendar, and are gone from December 28. */
export function isWishlistSeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 10 && day >= 25) || (month === 11 && day <= 27);
}

/** The name a new Christmas wishlist starts with; a list already called this is reopened instead of duplicated. */
export const wishlistTitle = "My Christmas game wishlist";

export function isWishlist(title: string): boolean {
  return title.trim().toLowerCase() === wishlistTitle.toLowerCase();
}
