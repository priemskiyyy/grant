import type { FactFor } from "src/types/FactFor";
import type { Ref } from "src/types/Ref";

/** An id may have a type of its own, and is still text. */
type Kind<Value> = Value extends string
  ? string
  : Value extends number
    ? number
    : Value extends boolean
      ? boolean
      : never;

/** The facts that a field can be compared with. Without a type for the person, any name is one. */
export type RefTo<Value, Me> = string extends keyof Me
  ? Ref<string, Kind<Value>>
  : Ref<FactFor<Me, Value>, unknown>;
