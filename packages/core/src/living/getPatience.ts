const FIRST = 1_000;
const LONGEST = 60_000;

/** How long to wait after so many failures in a row: twice as long each time, and at most a minute. */
export const getPatience = (failures: number): number =>
  Math.min(FIRST * 2 ** (failures - 1), LONGEST);
