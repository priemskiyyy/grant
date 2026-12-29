import type { Refusal } from "@priemskiyyy/grant";
import type { FieldLocked } from "src/errors/FieldLocked";
import type { Hidden } from "src/errors/Hidden";
import type { Never } from "src/errors/Never";
import type { NoRole } from "src/errors/NoRole";
import type { NotThisRow } from "src/errors/NotThisRow";

/**
 * The error for each refusal. A rule of `never` keeps its name, and fields keep theirs.
 *
 * There is none for `unavailable`, because `provide` fails with it before anybody can ask.
 */
export type ErrorOf<One extends Refusal> = One extends { status: "notFound" }
  ? Hidden
  : One extends { because: "role" }
    ? NoRole
    : One extends { because: "row" }
      ? NotThisRow
      : One extends { because: "never"; rule: infer Rule }
        ? { rule: Rule } & Never
        : One extends { because: "field"; fields: infer Fields }
          ? { fields: Fields } & FieldLocked
          : never;
