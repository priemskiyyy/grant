import { GrantError } from "@priemskiyyy/grant";
import { findProvided } from "../../context/findProvided.js";
import type { Provided } from "../../types/internal/Provided.js";

/** What the app provides here, or an error that says who looked for it. */
export const useProvided = (reader: string): Provided => {
  const provided = findProvided();

  if (provided === undefined) {
    throw new GrantError(
      "not loaded",
      `${reader} needs a <GrantProvider {grant}> above it, and is asked while a component is made.`,
    );
  }

  return provided;
};
