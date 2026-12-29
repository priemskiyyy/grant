/** A moment in milliseconds, or `NaN` for what is none. */
export const readMoment = (moment: unknown): number => {
  if (moment instanceof Date) {
    return moment.getTime();
  }

  if (typeof moment === "number") {
    return moment;
  }

  return NaN;
};
