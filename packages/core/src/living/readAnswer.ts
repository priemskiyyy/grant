import { readPerson } from "src/living/readPerson";
import { refuseRights } from "src/living/refuseRights";
import type { Person } from "src/types/Person";
import { isRecord } from "src/utils/isRecord";

/** Reads what an adapter answers. */
export const readAnswer = (
  answer: unknown,
): { revision: number; person: Person } => {
  if (
    !isRecord(answer) ||
    typeof answer.revision !== "number" ||
    Number.isNaN(answer.revision)
  ) {
    return refuseRights(
      "the adapter answered without a `revision`, so nobody can tell an old answer from a new one.",
    );
  }

  return { revision: answer.revision, person: readPerson(answer) };
};
