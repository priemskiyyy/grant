import { GrantError } from "@priemskiyyy/grant";

/** Says which column cannot be compared, instead of a query that finds the wrong rows. */
export const refuse =
  (field: string, type: string, advice: string) => (): never => {
    throw new GrantError(
      "bad resources",
      `a rule compares "${field}", and its column is a ${type}. ${advice}`,
    );
  };
