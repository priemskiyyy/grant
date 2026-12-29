import type { IsOne } from "src/types/internal/IsOne";

type KeysIn<Options> = Options extends unknown ? keyof Options : never;

/** Whether the compiler knows if there is an `as`, and which one. Several kinds of options are looked at together, because one of them may have another name, or none. */
export type IsSure<Options> = [Options] extends [
  { as: infer As extends string },
]
  ? IsOne<As>
  : "as" extends KeysIn<Options>
    ? [Options, "as"] extends [{ as?: infer As }, keyof Options]
      ? // Nobody said anything about it, and then this is any text.
        string extends As
        ? true
        : false
      : false
    : true;
