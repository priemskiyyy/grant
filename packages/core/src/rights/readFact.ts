import type { Plain } from "src/types/Plain";
import type { Who } from "src/types/Who";

type Fact =
  | { status: "known"; values: Plain[] }
  | { status: "missing" }
  | { status: "nobody" };

const isListWithNull = (fact: Plain | Plain[]) =>
  Array.isArray(fact) && fact.includes(null);

/**
 * What a fact is for this person. A guest has no id, and that is known, so nothing is theirs. Anything else that is not there is missing.
 *
 * Nothing at all is missing, too: a person without a team is not the person of every object without a team.
 */
export const readFact = (name: string, who: Who | null): Fact => {
  if (who === null) {
    return { status: name === "id" ? "nobody" : "missing" };
  }

  const fact = Object.hasOwn(who, name) ? who[name] : null;

  // `array_agg` over a left join gives a list with a null in it.
  if (fact === undefined || fact === null || isListWithNull(fact)) {
    return { status: "missing" };
  }

  if (Array.isArray(fact)) {
    return { status: "known", values: fact };
  }

  return { status: "known", values: [fact] };
};
