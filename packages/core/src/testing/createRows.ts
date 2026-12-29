import { isRef } from "src/rules/isRef";
import { findPlan } from "src/testing/internal/findPlan";
import { ORIGINS } from "src/testing/internal/ORIGINS";
import type { Plan } from "src/types/Plan";
import type { Resources } from "src/types/Resources";
import type { RowOf } from "src/types/RowOf";
import type { Term } from "src/types/Term";
import type { Who } from "src/types/Who";
import type { WhoOption } from "src/types/WhoOption";
import { isNumber } from "src/utils/isNumber";
import { unique } from "src/utils/unique";

/** The values of a rule itself. A fact of the person is what this person has. */
const listGiven = ({ given }: Term, who: Who): unknown[] => {
  if (isRef(given)) {
    return [Reflect.get(who, given.my) ?? []].flat();
  }

  return given;
};

/** What a field can be so that this rule changes its mind. */
const listValues = (term: Term, who: Who): unknown[] => {
  const given = listGiven(term, who);

  if (term.word === "has") {
    return [[], ...given.map((one) => [one])];
  }

  if (term.word === "is" || term.word === "not") {
    return given.flatMap((one) => {
      if (typeof one === "boolean") {
        return [true, false];
      }

      return [one];
    });
  }

  // The border is where people err: at most 100, or less than 100.
  return given.filter(isNumber).flatMap((one) => [one - 1, one, one + 1]);
};

const listTerms = ({ roles, nevers }: Plan) =>
  [
    ...[...roles.values()].flatMap(({ rules }) => [...rules.values()].flat()),
    ...[...nevers.values()].flatMap((rules) => [...rules.values()]),
  ].flat();

/**
 * More objects out of the ones that you have: each of them has one field changed, to a value where one of your rules changes its mind. A number right at its border, somebody else's, one without a team.
 *
 * It uses the values of your rules, of your objects and of the person, and invents none, because a database may not take them. So give two objects that are as different as they can be.
 *
 * @example
 * ```ts
 * const rows = createRows({ grant, type: "ticket", rows: [mine, other] });
 *
 * await attack({ grant, type: "ticket", rows, ask });
 * ```
 */
export function createRows<
  Rules extends Resources,
  Type extends keyof Rules & string,
>(
  options: {
    grant: { resources: Rules };
    type: Type;
    rows: RowOf<Rules[Type]>[];
    /** The id of a new one. Without it, it is `t1-1`, `t1-2` and so on. */
    id?: (row: RowOf<Rules[Type]>, index: number) => string;
  } & WhoOption<Rules>,
): RowOf<Rules[Type]>[];

export function createRows({
  grant,
  type,
  rows,
  who = { id: "somebody" },
  id = (row, index) => `${Reflect.get(row, "id")}-${index}`,
}: {
  grant: { resources: Resources };
  type: string;
  rows: object[];
  who?: Who;
  id?: (row: object, index: number) => string;
}): object[] {
  const { resources } = grant;
  const plan = findPlan(ORIGINS.get(resources) ?? resources, type);
  const terms = listTerms(plan);

  const fields = unique([
    ...terms.map(({ field }) => field),
    ...[...plan.ways.values()].flat().map(({ field }) => field),
  ]).filter((field) => field !== "id");

  const found = new Map<string, unknown[]>(
    fields.map((field) => [
      field,
      [
        ...rows.map((row): unknown => Reflect.get(row, field)),
        ...terms.flatMap((one) => {
          if (one.field !== field) {
            return [];
          }

          return listValues(one.term, who);
        }),
      ],
    ]),
  );

  const seen = new Set(rows.map((row) => JSON.stringify({ ...row, id: "" })));

  const made = rows.flatMap((row) =>
    [...found].flatMap(([field, values]) =>
      values.flatMap((value) => {
        const next = { ...row, [field]: value, id: "" };
        const key = JSON.stringify(next);

        if (value === undefined || seen.has(key)) {
          return [];
        }

        seen.add(key);

        return [{ row, next }];
      }),
    ),
  );

  return [
    ...rows,
    ...made.map(({ row, next }, index) => ({
      ...next,
      id: id(row, index + 1),
    })),
  ];
}
