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