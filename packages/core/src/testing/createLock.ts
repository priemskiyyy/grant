import { opensField } from "src/rights/opensField";
import { describeTerm } from "src/rules/describeTerm";
import { readResources } from "src/rules/readResources";
import type { Conditions } from "src/types/Conditions";
import type { Plan } from "src/types/Plan";
import type { Resources } from "src/types/Resources";
import type { RightsLock } from "src/types/RightsLock";
import { spell } from "src/utils/spell";
import { unique } from "src/utils/unique";

/** Sorted, because an order that means nothing is no change. */
const describe = (conditions: Conditions) =>
  unique(conditions.map(({ field, term }) => describeTerm(field, term))).sort();

const describeRule = (rule: Conditions[]) => {
  if (rule.some(({ length }) => length === 0)) {
    return ["always"];
  }

  return unique(
    rule.map((conditions) => describe(conditions).join(" and ")),
  ).sort();
};

const listFacts = (plan: Plan): [string, string[]][] => {
  const { type, can, roles, nevers, ways, locks } = plan;
  const at = spell(type);

  const given = can.flatMap((action) =>
    [...roles].flatMap(([role, { rules }]): [string, string[]][] => {
      const rule = rules.get(action);

      if (rule === undefined) {
        return [];
      }

      return [[`${at}.${spell(action)} by ${spell(role)}`, describeRule(rule)]];
    }),
  );

  const forbidden = [...nevers].flatMap(([action, rules]) =>
    [...rules].map(([rule, conditions]): [string, string[]] => [
      `${at}.${spell(action)} never ${spell(rule)}`,
      describe(conditions),
    ]),
  );

  const opened = [...locks].flatMap(([field, lock]) =>
    (["read", "write"] satisfies ("read" | "write")[]).flatMap(
      (side): [string, string[]][] => {
        if (lock[side] === null) {
          return [];
        }

        return [
          [
            `${at}.${spell(field)} only ${side}`,
            [...roles.keys()]
              .flatMap((role) => {
                if (!opensField(plan, role, field, side)) {
                  return [];
                }

                return [spell(role)];
              })
              .sort(),
          ],
        ];
      },
    ),
  );

  const inside = [...ways].map(([parent, found]): [string, string[]] => [
    `${at} inside ${spell(parent)}`,
    unique(
      found.map(
        ({ field, op, isShared }) =>
          `${spell(field)} ${op} its id${isShared ? ", shared" : ""}`,
      ),
    ).sort(),
  ]);

  return [...given, ...forbidden, ...opened, ...inside];
};

/**
 * What every role may do, as text. Keep it in a file or in a snapshot, and a change of rights is a line in the review, also when somebody only wanted to tidy up.
 *
 * It says what the rules mean and not how they are written: moving lines around changes nothing.
 *
 * @example
 * ```ts
 * expect(createLock(resources)).toMatchSnapshot();
 * // { "ticket.reply by agent": ["assignee is me", "team is my teams"], ... }
 * ```
 */
export const createLock = (resources: Resources): RightsLock =>
  Object.fromEntries(
    readResources(resources)
      .flatMap(listFacts)
      .sort(([one], [other]) => Number(one > other) - Number(one < other)),
  );
