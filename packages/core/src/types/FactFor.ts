import type { Item } from "src/types/Item";

/** Whether two types have a value in common. */
type Meets<One, Other> = [One] extends [Other]
  ? true
  : [Other] extends [One]
    ? true
    : false;

/** The names of the facts that can be compared with a field. */
export type FactFor<Me, Value> = {
  [Name in keyof Me & string]-?: Meets<
    NonNullable<Item<NonNullable<Me[Name]>>>,
    NonNullable<Value>
  > extends true
    ? Name
    : never;
}[keyof Me & string];
