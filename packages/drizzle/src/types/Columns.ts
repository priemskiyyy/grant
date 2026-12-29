import type { Plain } from "@priemskiyyy/grant";

type Widened<Value> = Value extends string
  ? string
  : Value extends number
    ? number
    : Value extends boolean
      ? boolean
      : unknown;

/** Also a list that nobody can change. Text has an index, too, and no `flatMap`. */
type List<Item> = { [index: number]: Item; flatMap: unknown };

/** What has to come out of a column so that a rule can compare it. */
type DataFor<Value> = [NonNullable<Value>] extends [Plain]
  ? Widened<NonNullable<Value>>
  : [NonNullable<Value>] extends [List<infer Item extends Plain>]
    ? Widened<Item>[]
    : unknown;

/** The columns with the fields of an object: a table, a view, or an object of columns, also of several tables. */
export type Columns<Row> = {
  [Field in keyof Row & string]?: { _: { data: DataFor<Row[Field]> } };
};
