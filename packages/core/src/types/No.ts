/** Without rules under `never`, nobody has to explain one. */
type NoBecauseOfRule<Rule extends string> = [Rule] extends [never]
  ? never
  : { status: "no"; because: "never"; rule: Rule };

/**
 * - `role`: no role of this person works on this object. `needs` are the roles that could.
 * - `row`: one does, and its condition does not hold for this object.
 * - `never`: forbidden for everybody. `rule` is the name you gave it.
 * - `field`: the action is fine, and not for these fields.
 */
export type No<
  Rule extends string = string,
  RoleName extends string = string,
  Field extends string = string,
> =
  | { status: "no"; because: "role"; needs: RoleName[] }
  | { status: "no"; because: "row" }
  | NoBecauseOfRule<Rule>
  | { status: "no"; because: "field"; fields: Field[] };
