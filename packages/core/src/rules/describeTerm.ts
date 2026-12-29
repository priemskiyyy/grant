import { isRef } from "src/rules/isRef";
import type { Term } from "src/types/Term";
import { spell } from "src/utils/spell";

const WORDS = {
  is: "is",
  not: "is not",
  has: "has",
  lte: "is at most",
  gte: "is at least",
} satisfies { [Word in Term["word"]]: string };

const describeGiven = ({ given }: Term) => {
  if (isRef(given) && given.my === "id") {
    return "me";
  }

  if (isRef(given)) {
    return `my ${spell(given.my)}`;
  }

  if (given.length === 0) {
    return "one of nothing";
  }

  // Sorted, because an order that means nothing is no change.
  return given
    .map((value) => JSON.stringify(value))
    .sort()
    .join(" or ");
};

/** One condition in words, such as `state is "open"` or `team is my teams`. */
export const describeTerm = (field: string, term: Term): string =>
  `${spell(field)} ${WORDS[term.word]} ${describeGiven(term)}`;
