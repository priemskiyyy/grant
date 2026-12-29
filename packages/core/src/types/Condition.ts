import type { List } from "src/types/List";
import type { Plain } from "src/types/Plain";
import type { RefTo } from "src/types/RefTo";

type Range<Limit> = { gte: Limit; lte?: Limit } | { lte: Limit; gte?: Limit };

/** Only numbers, because a database sorts text in its own way. */
type RangeOf<Value, Me> = Value extends number
  ? Range<number | RefTo<number, Me>>
  : never;

type ConditionOfOne<Value, Me> =
  | Value
  | RefTo<Value, Me>
  | { not: Value | List<Value> | RefTo<Value, Me> }
  | { in: List<Value> | RefTo<Value, Me> }
  | RangeOf<NonNullable<Value>, Me>;

type ConditionOfList<Item, Me> = { has: Item | RefTo<Item, Me> };

/** Whether there is a value at all can be asked of any field, such as `deleted: null`. */
type ConditionOfNull<Value> = null extends Value ? null | { not: null } : never;

type NoCondition =
  "A rule compares only text, numbers, true, false and null, or a list of them. Keep a moment as a number.";

/**
 * What has to hold for one field. Several words in one condition all have to hold, so `{ gte: 10, lte: 100 }` is a range.
 *
 * - a value or a fact: the field is this, or one of them when the fact is a list
 * - `not`: the field is none of them
 * - `in`: the field is one of them
 * - `gte`, `lte`: a number that is not smaller, or not larger
 * - `has`: a list with this in it
 *
 * Any other field, such as a `Date`, can only be `null` or `{ not: null }`.
 */
export type Condition<Value, Me> = [NonNullable<Value>] extends [Plain]
  ? ConditionOfOne<Exclude<Value, undefined>, Me>
  : [NonNullable<Value>] extends [List<infer Item extends Plain>]
    ? ConditionOfList<Item, Me> | ConditionOfNull<Value>
    : null extends Value
      ? ConditionOfNull<Value>
      : NoCondition;
