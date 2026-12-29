import { readAnswer } from "src/living/readAnswer";
import { refuseRights } from "src/living/refuseRights";

/** What is known already about whoever starts, or null. */
export const readFirst = (who: string | null, loaded: unknown) => {
  if (loaded === undefined) {
    return null;
  }

  const first = readAnswer(loaded);
  const id = first.person.who?.id ?? null;

  if (id !== who) {
    return refuseRights("`loaded` is about somebody else than `who`.");
  }

  return first;
};
