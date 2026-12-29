import { GrantError } from "src/errors/GrantError";
import { answer } from "src/rights/answer";
import { explain } from "src/rights/explain";
import { isLive } from "src/rights/isLive";
import { joinClaims } from "src/rights/joinClaims";
import { listClaims } from "src/rights/listClaims";
import { listNeeded } from "src/rights/listNeeded";
import { toTree } from "src/rights/toTree";
import { isNothing } from "src/trees/isNothing";
import { joinAnd } from "src/trees/joinAnd";
import { negate } from "src/trees/negate";
import type { Answer } from "src/types/Answer";
import type { AnyAsk } from "src/types/AnyAsk";
import type { Decision } from "src/types/Decision";
import type { Ever } from "src/types/Ever";
import type { FieldAccess } from "src/types/FieldAccess";
import type { Person } from "src/types/Person";
import type { Plan } from "src/types/Plan";
import type { Tree } from "src/types/Tree";
import type { Why } from "src/types/Why";
import { isString } from "src/utils/isString";
import { once } from "src/utils/once";

type Options = {
  plan: Plan;
  plans: Plan[];
  action: string;
  person: Person | null;
  now: () => number;
  access: (field: string, row: object) => FieldAccess;
  tell: (answer: Answer) => void;
};

const listNeeds = ({ roles }: Plan, action: string) =>
  [...roles].flatMap(([role, { rules }]) => {
    // Everybody is `anyone`, so nobody needs to become it.
    if (role === "anyone" || !rules.has(action)) {
      return [];
    }

    return [role];
  });

/** Makes one question, such as `rights.ticket.reply`. */
export const createAsk = (options: Options): AnyAsk => {
  const { plan, plans, action, person, now, access, tell } = options;

  const readRules = once((known: Person) => ({
    needed: listNeeded(plan, action),
    claims: listClaims(plan, known, action),
    nevers: [...(plan.nevers.get(action) ?? [])].map(([rule, conditions]) => ({
      rule,
      tree: toTree(conditions, { who: known.who, isNever: true }),
    })),
  }));

  const getRules = (known: Person, moment: number) => {
    const { claims, ...rest } = readRules(known);

    return {
      ...rest,
      claims: claims.filter(({ held }) => isLive(held, moment)),
    };
  };

  const getTree = (known: Person): Tree => {
    const { claims, nevers } = getRules(known, now());

    return joinAnd([
      joinClaims(claims),
      ...nevers.map(({ tree }) => negate(tree)),
    ]);
  };

  const decide = (row: object, fields: string[], moment: number): Decision => {
    if (person === null) {
      return { status: "unknown", because: "rights" };
    }

    return answer({
      ...getRules(person, moment),
      row,
      isNew: action === "create",
      needs: listNeeds(plan, action),
      locked: fields.filter((field) => access(field, row) !== "write"),
    });
  };

  const ask = (row: object, { fields = [] }: { fields?: string[] } = {}) => {
    const decision = decide(row, fields, now());
    const id: unknown = Reflect.get(row, "id");

    tell({
      who: person?.who?.id ?? null,
      action: `${plan.type}.${action}`,
      on: isString(id) ? id : null,
      decision,
    });

    return decision;
  };

  const ever = (): Ever => {
    if (person === null) {
      return { status: "unknown" };
    }

    if (isNothing(getTree(person))) {
      return { status: "no" };
    }

    return { status: "yes" };
  };

  const where = () => {
    if (person === null) {
      throw new GrantError(
        "not loaded",
        `${plan.type}.${action}.where() was asked before the rights were there. An empty list would look like an answer.`,
      );
    }

    return getTree(person);
  };

  const why = (
    row: object,
    { fields = [] }: { fields?: string[] } = {},
  ): Why => {
    const moment = now();
    const decision = decide(row, fields, moment);

    if (person === null) {
      return { decision, who: null, roles: [], nevers: [] };
    }

    return {
      decision,
      who: person.who?.id ?? null,
      ...explain({ plan, plans, action, person, now: moment, row }),
    };
  };

  return Object.assign(ask, {
    ever,
    where,
    why,
    needs: listNeeded(plan, action),
  });
};
