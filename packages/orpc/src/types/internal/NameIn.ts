import type { TypeOf } from "src/types/internal/TypeOf";

/** The name under which a procedure finds the object. */
export type NameIn<Options, Name extends string> = Options extends {
  as: infer As extends string;
}
  ? As
  : TypeOf<Name>;
