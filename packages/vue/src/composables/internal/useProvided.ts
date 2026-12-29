import { GrantError } from "@priemskiyyy/grant";
import { GRANT } from "src/context/GRANT";
import { getCurrentScope, inject } from "vue";

const find = () => {
  // After an `await`, and in a component that is only a function, nobody would ever stop to listen.
  if (getCurrentScope() === undefined) {
    return undefined;
  }

  return inject(GRANT, undefined);
};

/** What the app provides here, or an error that says who looked for it. */
export const useProvided = (reader: string) => {
  const provided = find();

  if (provided === undefined) {
    throw new GrantError(
      "not loaded",
      `${reader} needs a <GrantProvider :grant="grant"> above it, and is asked in the setup of a component.`,
    );
  }

  return provided;
};
