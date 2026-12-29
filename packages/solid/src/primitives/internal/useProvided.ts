import { GrantError } from "@priemskiyyy/grant";
import { useContext } from "solid-js";
import { GrantContext } from "src/context/GrantContext";

/** What the app provides here, or an error that says who looked for it. */
export const useProvided = (reader: string) => {
  const provided = useContext(GrantContext);

  if (provided === undefined) {
    throw new GrantError(
      "not loaded",
      `${reader} needs a <GrantProvider grant={grant}> above it, and is asked while a component is made.`,
    );
  }

  return provided;
};
