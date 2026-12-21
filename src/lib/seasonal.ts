/** Returns true during the winter snow months (December, January, February) in the visitor's local calendar. */
export function isSnowSeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  return month === 11 || month === 0 || month === 1;
}