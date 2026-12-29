import type { Change } from "src/types/Change";
import { describeHeld } from "@priemskiyyy/grant";

/** One change in a few words, such as `given: editor on folder f1`. */
export const describeChange = (change: Change): string => {
  if (change.type === "person") {
    return `${change.who ?? "a guest"} is here`;
  }

  if (change.type === "failed") {
    return `could not load: ${change.message}`;
  }

  if (change.type === "recovered") {
    return "loading works again";
  }

  return `${change.type}: ${describeHeld(change.held)}`;
};
