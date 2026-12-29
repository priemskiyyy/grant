import { isRef } from "src/rules/isRef";
import { describeTerm } from "src/rules/describeTerm";
import { replaceAt } from "src/testing/plants/replaceAt";
import type { Conditions } from "src/types/Conditions";
import type { Planted } from "src/types/Planted";
import type { Term } from "src/types/Term";

/** One more and one less, because "at most" is easily "less than". */
const moveBorder = (term: Term): Term[] => {
  const { word, given } = term;

  if ((word !== "lte" && word !== "gte") || isRef(given)) {
    return [];
  }

  return [-1, 1].map((step) => ({
    word,
    given: given.map((one) => one + step),
  }));
};

/** Every condition once left out, and every border once moved. */
export const changeConditions = (
  conditions: Conditions,
): Planted<Conditions>[] =>
  conditions.flatMap(({ field, term }, at) => {
    const rule = describeTerm(field, term);

    return [
      { name: `without "${rule}"`, value: replaceAt(conditions, at, []) },
      ...moveBorder(term).map((next) => ({
        name: `"${describeTerm(field, next)}" and not "${rule}"`,
        value: replaceAt(conditions, at, [{ field, term: next }]),
      })),
    ];
  });
