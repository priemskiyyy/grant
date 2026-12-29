import type { Grant } from "src/Grant";
import { question } from "src/rights/question";
import { describeDecision } from "src/rights/describeDecision";
import type { Held } from "src/types/Held";
import type { Resources } from "src/types/Resources";
import type { RowOf } from "src/types/RowOf";
import type { Verdicts } from "src/types/Verdicts";
import type { Who } from "src/types/Who";
import type { WhoOption } from "src/types/WhoOption";

const isExpected = (expected: string, got: string) =>
  got === expected || got.startsWith(`${expected} `);

/**
 * Every role and every action, decided by a person and not by the rules. A new action or a new role does not compile until somebody has written it down. Returns what is different.
 *
 * Every role is `everywhere`, and `nobody` is somebody without one.
 *
 * @example
 * ```ts
 * const problems = matrix({
 *   grant,
 *   type: "folder",
 *   row: { id: "f1", team: "t1" },
 *   expect: {
 *     nobody: { read: "role", rename: "role" },
 *     editor: { read: "yes", rename: "yes" },
 *     viewer: { read: "yes", rename: "role" },
 *   },
 * });
 *
 * expect(problems).toEqual([]); // or ["viewer folder.rename: expected yes, got role"]
 * ```
 */
export function matrix<
  Rules extends Resources,
  Type extends keyof Rules & string,
>(
  options: {
    grant: Grant<Rules>;
    type: Type;
    row: RowOf<Rules[Type]>;
    expect: Verdicts<Rules[Type]>;
  } & WhoOption<Rules>,
): string[];

export function matrix({
  grant,
  type,
  row,
  who = { id: "somebody" },
  expect,
}: {
  grant: { with: (loaded: { who: Who; held: Held[] }) => object };
  type: string;
  row: object;
  who?: Who;
  expect: { [role: string]: { [action: string]: string } };
}): string[] {
  return Object.entries(expect).flatMap(([role, actions]) => {
    const held: Held[] = role === "nobody" ? [] : [{ role, on: "everywhere" }];

    const rights = grant.with({ who, held });

    return Object.entries(actions).flatMap(([action, expected]) => {
      const name = `${type}.${action}`;
      const decision = question(rights, name)?.(row);

      const got =
        decision === undefined ? "no such action" : describeDecision(decision);

      if (isExpected(expected, got)) {
        return [];
      }

      return [`${role} ${name}: expected ${expected}, got ${got}`];
    });
  });
}
