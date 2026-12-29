import { readFact } from "src/rights/readFact";
import { isRef } from "src/rules/isRef";
import { ALL } from "src/trees/ALL";
import { joinAnd } from "src/trees/joinAnd";
import { joinOr } from "src/trees/joinOr";
import { negate } from "src/trees/negate";
import { NOTHING } from "src/trees/NOTHING";
import type { Conditions } from "src/types/Conditions";
import type { Plain } from "src/types/Plain";
import type { Term } from "src/types/Term";
import type { Tree } from "src/types/Tree";
import type { Who } from "src/types/Who";
import { isNumber } from "src/utils/isNumber";

/** Who asks: a role, that has to give nothing when in doubt, or a `never`, that has to forbid. */
type Options = { who: Who | null; isNever: boolean };

const compare = (
  field: string,
  word: Term["word"],
  values: Plain[],
  whenInDoubt: Tree,
): Tree => {
  if (word === "is" || word === "has") {
    return joinOr(values.map((value) => ({ field, op: word, value })));
  }

  if (word === "not") {
    return negate(joinOr(values.map((value) => ({ field, op: "is", value }))));
  }

  const limits = values.filter(isNumber);

  if (limits.length < values.length) {
    return whenInDoubt;
  }

  return joinOr(limits.map((value) => ({ field, op: word, value })));
};

const readTerm = (field: string, term: Term, options: Options): Tree => {
  const whenInDoubt = options.isNever ? ALL : NOTHING;

  if (!isRef(term.given)) {
    return compare(field, term.word, term.given, whenInDoubt);
  }

  const fact = readFact(term.given.my, options.who);

  if (fact.status === "known") {
    return compare(field, term.word, fact.values, whenInDoubt);
  }

  if (fact.status === "missing") {
    return whenInDoubt;
  }

  // Everything is "not theirs", and that is enough for a `never`, and too little for a role.
  if (options.isNever && term.word === "not") {
    return ALL;
  }

  return NOTHING;
};

/** Puts the facts of a person into conditions, so that they are only about the object. */
export const toTree = (conditions: Conditions, options: Options): Tree =>
  joinAnd(conditions.map(({ field, term }) => readTerm(field, term, options)));
