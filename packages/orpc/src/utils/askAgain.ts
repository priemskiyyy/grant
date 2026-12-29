import { admit } from "@priemskiyyy/grant";
import type { Outcome, Refusal, Resources } from "@priemskiyyy/grant";
import type { Check } from "src/types/internal/Check";

type Question = {
  checks: Check[];
  /** Who asks now. */
  person: string | null;
  /** The rights of that one, as they were loaded last. */
  outcome: Outcome<Resources>;
  load: (person: string | null) => Promise<Outcome<Resources>>;
};

const findRefusal = (outcome: Outcome<Resources>, checks: Check[]) => {
  for (const check of checks) {
    const admission = admit(outcome, check);

    if (admission.status !== "yes") {
      return admission;
    }
  }

  return null;
};

/**
 * Asks for everything that was checked before, with the rights of now. A later check may have waited for whoever sends, and meanwhile somebody took a role away.
 *
 * Where a middleware in between found somebody else, each check is asked for the person who asked it then.
 */
export const askAgain = async ({
  checks,
  person,
  outcome,
  load,
}: Question): Promise<Refusal | null> => {
  for (const asker of new Set(checks.map((check) => check.person))) {
    const now = asker === person ? outcome : await load(asker);

    const refusal = findRefusal(
      now,
      checks.filter((check) => check.person === asker),
    );

    if (refusal !== null) {
      return refusal;
    }
  }

  return null;
};
