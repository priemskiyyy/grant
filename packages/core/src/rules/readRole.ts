import { readRule } from "src/rules/readRule";
import { refuse } from "src/rules/refuse";
import type { Conditions } from "src/types/Conditions";
import type { RolePlan } from "src/types/RolePlan";
import { isRecord } from "src/utils/isRecord";

type Options = { type: string; can: string[]; role: string; what: unknown };

const listRules = ({ type, role, what }: Options): [string, unknown][] => {
  if (Array.isArray(what)) {
    return what.map((action: unknown) => [`${action}`, "always"]);
  }

  if (isRecord(what)) {
    return Object.entries(what);
  }

  return refuse(
    `the role "${role}" of "${type}" is neither "everything", nor a list of actions, nor an object with them.`,
  );
};

/** Reads what a role may do. */
export const readRole = (options: Options): RolePlan => {
  const { type, can, role, what } = options;

  if (what === "everything") {
    return {
      isEverything: true,
      rules: new Map(can.map((action) => [action, [[]]])),
    };
  }

  const rules = new Map<string, Conditions[]>();

  for (const [action, rule] of listRules(options)) {
    if (!can.includes(action)) {
      refuse(
        `the role "${role}" has "${type}.${action}", which is not in \`can\`.`,
      );
    }

    // Left out with `undefined`, such as by a flag.
    if (rule !== undefined) {
      rules.set(action, readRule(rule, `"${type}.${action}" of "${role}"`));
    }
  }

  return { isEverything: false, rules };
};
