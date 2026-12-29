import { refuseRights } from "src/living/refuseRights";
import type { Plain } from "src/types/Plain";
import type { Who } from "src/types/Who";
import { isPlain } from "src/utils/isPlain";
import { isRecord } from "src/utils/isRecord";
import { isString } from "src/utils/isString";

const isFact = (fact: unknown): fact is Plain | Plain[] =>
  isPlain(fact) ||
  // `every` jumps over a hole, and then a `never` would be passed.
  (Array.isArray(fact) && Array.from<unknown>(fact).every(isPlain));

/** `{a,b}` from Postgres or `["a","b"]` from a column with text. Nobody read it, so it matches nothing, and a `never` with that list would be passed. */
const looksLikeList = (fact: unknown) =>
  isString(fact) && /^(\{.*\}|\[.*\])$/s.test(fact);

/** Not known, and a rule closes because of it. `NaN` and infinity are no numbers for a database. */
const isMissing = (fact: unknown) =>
  fact === undefined ||
  looksLikeList(fact) ||
  (typeof fact === "number" && !isPlain(fact));

/** Reads the person with the facts. */
export const readWho = (who: unknown): Who | null => {
  if (who === null) {
    return null;
  }

  if (!isRecord(who) || !isString(who.id) || who.id === "") {
    return refuseRights(
      "`who` has no `id`. Give { id } with the facts that your rules look at, or null for a guest.",
    );
  }

  const facts = Object.entries(who).flatMap(
    ([name, fact]): [string, Plain | Plain[]][] => {
      if (isMissing(fact)) {
        return [];
      }

      if (isFact(fact)) {
        // A list of the app may change later, and then nobody could tell the old one from the new one.
        return [[name, Array.isArray(fact) ? [...fact] : fact]];
      }

      return refuseRights(
        `the fact "${name}" is neither text, a number, true, false, nor a list of them. Give a moment as a number.`,
      );
    },
  );

  return { ...Object.fromEntries(facts), id: who.id };
};
