import { listMissing } from "src/rights/listMissing";
import { judge } from "src/rights/judge";
import { decide } from "src/trees/decide";
import { listUnclear } from "src/trees/listUnclear";
import type { Claim } from "src/types/Claim";
import type { Decision } from "src/types/Decision";
import type { Tree } from "src/types/Tree";
import { unique } from "src/utils/unique";

type Options = {
  row: object;
  /** There is no object yet, so what is missing is no mistake. */
  isNew: boolean;
  needed: string[];
  /** Of the roles that did not end. */
  claims: Claim[];
  nevers: { rule: string; tree: Tree }[];
  needs: string[];
  locked: string[];
};

const listFields = (trees: Tree[], row: object) =>
  unique(trees.flatMap((tree) => listUnclear(tree, row)));

const turnDown = ({ row, claims, needs }: Options): Decision => {
  const judged = claims.map((claim) => ({ ...claim, says: judge(claim, row) }));

  // One of these roles may be the one that says yes, and only the field knows.
  const doubts = judged.flatMap(({ here, rule, says }) => {
    if (says !== "unclear") {
      return [];
    }

    return [here, rule];
  });

  // A role gives nothing because of a field that a new object does not have yet. Something else in a field is a mistake also there.
  const fields = listFields(doubts, row).filter(
    (field) => Reflect.get(row, field) !== undefined,
  );

  if (fields.length > 0) {
    return { status: "unknown", because: "fields", fields };
  }

  const isHere = judged.some(
    ({ here, says }) => says === "not this row" || decide(here, row) === "yes",
  );

  if (isHere) {
    return { status: "no", because: "row" };
  }

  return { status: "no", because: "role", needs };
};

/** The answer to one question. In doubt it is never a yes. */
export const answer = (options: Options): Decision => {
  const { row, isNew, needed, claims, nevers, locked } = options;
  // An object that came without a field would pass a `never` that looks at it.
  const missing = isNew ? [] : listMissing(needed, row);

  if (missing.length > 0) {
    return { status: "unknown", because: "fields", fields: missing };
  }

  if (!claims.some((claim) => judge(claim, row) === "yes")) {
    return turnDown(options);
  }

  const never = nevers.find(({ tree }) => decide(tree, row) === "yes");

  if (never !== undefined) {
    return { status: "no", because: "never", rule: never.rule };
  }

  const doubts = nevers.filter(({ tree }) => decide(tree, row) === "unclear");

  if (doubts.length > 0) {
    const trees = doubts.map(({ tree }) => tree);

    return {
      status: "unknown",
      because: "fields",
      fields: listFields(trees, row),
    };
  }

  if (locked.length > 0) {
    return { status: "no", because: "field", fields: locked };
  }

  return { status: "yes" };
};
