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

/** After his last run Santa rests: December 28–30 inclusive he sits worn out in the corner, then he is gone until next year. */
export function isSantaRestSeason(date: Date = new Date()): boolean {
  return date.getMonth() === 11 && date.getDate() >= 28 && date.getDate() <= 30;
}

/** The Christmas wishlist elements run November 25 through December 27 inclusive every year in the visitor's local calendar, and are gone from December 28. */
export function isWishlistSeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 10 && day >= 25) || (month === 11 && day <= 27);
}

/** The name a new Christmas wishlist starts with; an existing list with this name is reopened instead of duplicated. */
export const wishlistTitle = "My Christmas game wishlist";

export function isWishlist(title: string): boolean {
  return title.trim().toLowerCase() === wishlistTitle.toLowerCase();
}

/** New Year: December 31 and January 1 Santa sits in the corner again, rested, with year glasses and a lit sparkler. */
export function isNewYearSantaSeason(date: Date = new Date()): boolean {
  return (date.getMonth() === 11 && date.getDate() === 31) || (date.getMonth() === 0 && date.getDate() === 1);
}

/** The year on Santa's glasses: the one about to begin on December 31, the one that just began on January 1. */
export function newYearNumber(date: Date = new Date()): number {
  return date.getMonth() === 11 ? date.getFullYear() + 1 : date.getFullYear();
}
