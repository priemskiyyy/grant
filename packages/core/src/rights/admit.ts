import { GrantError } from "src/errors/GrantError";
import { question } from "src/rights/question";
import { refuse } from "src/rules/refuse";
import type { ActionNames } from "src/types/ActionNames";
import type { Admitted } from "src/types/Admitted";
import type { FoundBy } from "src/types/FoundBy";
import type { No } from "src/types/No";
import type { Outcome } from "src/types/Outcome";
import type { Part } from "src/types/Part";
import type { Refusal } from "src/types/Refusal";
import type { RefusalOf } from "src/types/RefusalOf";
import type { Resources } from "src/types/Resources";
import type { Unknown } from "src/types/Unknown";

type Attempt = {
  action: string;
  row: object | null | undefined;
  changes?: { [field: string]: unknown };
};

type AnyOutcome =
  { status: "ok"; rights: object } | { status: "unavailable"; error: unknown };

/** What a server may say. The roles that could do it are nobody's business. */
const forbid = (decision: No): Refusal => {
  if (decision.because === "never") {
    return { status: "forbidden", because: "never", rule: decision.rule };
  }

  if (decision.because === "field") {
    return { status: "forbidden", because: "field", fields: decision.fields };
  }

  return { status: "forbidden", because: decision.because };
};

/** A server has to say something. Without the rights it says so, and without the whole object nobody may guess. */
const doubt = (action: string, decision: Unknown): Refusal => {
  if (decision.because === "rights") {
    return { status: "unavailable" };
  }

  throw new GrantError(
    "bad object",
    `"${action}" looks at ${decision.fields.map((field) => `"${field}"`).join(" and ")}, and the object came without it, or with something else in it. Load the whole object, and check what comes from outside before you ask.`,
  );
};

/**
 * What a server says to one request, for a framework that has no package here. `grant-hono` and `grant-effect` are made of it.
 *
 * Who may not read the object hears the same as if it was not there. With `changes`, the object has to be allowed as it is and as it will be, so nobody moves it where they have no rights.
 *
 * @throws {GrantError} `"bad object"` when a field is missing that a rule looks at, because then nobody knows.
 *
 * @example
 * ```ts
 * const admission = admit(await grant.for(session.user.id), {
 *   action: "folder.delete",
 *   row: await findFolder(id),
 * });
 *
 * if (admission.status !== "yes") {
 *   return answer(admission);
 * }
 * ```
 */
export function admit<
  Rules extends Resources,
  const Name extends ActionNames<Rules>,
  Row extends FoundBy<Rules, Name>,
  Changes extends Part<FoundBy<Rules, Name>> = never,
>(
  outcome: Outcome<Rules>,
  attempt: {
    action: Name;
    /** `null` and `undefined` when it was not found. */
    row: Row | null | undefined;
    /** What somebody wants to change, already checked by your schema. */
    changes?: Changes;
  },
): Admitted<Rules, Row> | RefusalOf<Rules, Name, Changes>;

export function admit(
  outcome: AnyOutcome,
  { action, row, changes = {} }: Attempt,
): { status: "yes"; row: object; rights: object } | Refusal {
  if (outcome.status === "unavailable") {
    return { status: "unavailable" };
  }

  const { rights } = outcome;
  const ask = question(rights, action);

  if (ask === null) {
    return refuse(`there is no action "${action}".`);
  }

  if (row === null || row === undefined) {
    return { status: "notFound" };
  }

  const [type = "", ...name] = action.split(".");
  const isNew = name.join(".") === "create";
  const read = question(rights, `${type}.read`);

  // What is `undefined` was left out, also for a database.
  const wanted = Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined),
  );

  const fields = Object.keys(wanted);

  /** Who may not see it does not learn that it is there. */
  const turnAway = (decision: No): Refusal => {
    if (isNew || read === null) {
      return forbid(decision);
    }

    const sees = read === ask ? decision : read(row);

    if (sees.status === "unknown") {
      return doubt(`${type}.read`, sees);
    }

    if (sees.status === "no") {
      return { status: "notFound" };
    }

    return forbid(decision);
  };

  const moments = fields.length === 0 ? [row] : [row, { ...row, ...wanted }];

  for (const moment of moments) {
    const decision = ask(moment, { fields });

    if (decision.status === "unknown") {
      return doubt(action, decision);
    }

    if (decision.status === "no") {
      return turnAway(decision);
    }
  }

  return { status: "yes", row, rights };
}
