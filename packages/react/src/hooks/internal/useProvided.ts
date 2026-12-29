import { GrantError } from "@priemskiyyy/grant";
import { use } from "react";
import { GrantContext } from "src/context/GrantContext";

/** What the tree provides, or an error that says who looked for it. */
export const useProvided = (reader: string) => {
  const provided = use(GrantContext);

  if (provided === null) {
    throw new GrantError(
      "not loaded",
      `${reader} needs a <GrantProvider grant={grant}> above it.`,
    );
  }

  return provided;
};
