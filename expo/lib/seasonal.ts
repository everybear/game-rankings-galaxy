import { sampleDataOn } from "@/lib/sample-data";

/** The Christmas wishlist elements run November 25 through December 27 inclusive every year in the phone's local calendar, and are gone from December 28. */
export function isWishlistSeason(date: Date = new Date()): boolean {
  // Store screenshots stay up all year, so they show the app without seasonal elements.
  if (sampleDataOn()) return false;
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 10 && day >= 25) || (month === 11 && day <= 27);
}

/** The name a new Christmas wishlist starts with; a list already called this is reopened instead of duplicated. */
export const wishlistTitle = "My Christmas game wishlist";

export function isWishlist(title: string): boolean {
  return title.trim().toLowerCase() === wishlistTitle.toLowerCase();
}
