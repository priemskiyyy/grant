import type { List } from "src/types/List";

/** The fields of an object whose value is like this. */
type FieldWith<Row, Value> = {
  [Field in keyof Row & string]-?: NonNullable<Row[Field]> extends Value
    ? Field
    : never;
}[keyof Row & string];

type Straight<Row> =
  FieldWith<Row, string> | { has: FieldWith<Row, List<string | null>> };

/** The field with the id of a parent, or the field with the list of all ancestors. With `shared` it is not where the object is, but who else has it. */
export type Way<Row> = Straight<Row> | { shared: Straight<Row> };
