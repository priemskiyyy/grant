import { isDate } from "src/utils/isDate";

/** A moment in milliseconds, or `NaN` for what is none. */
export const readMoment = (moment: unknown): number => {
  if (isDate(moment)) {
    return moment.getTime();
  }

  if (typeof moment === "number") {
    return moment;
  }

  return NaN;
};
