import type { ParentOf } from "src/types/ParentOf";
import type { Resources } from "src/types/Resources";

/** Everything that a role can be on. */
export type PlaceTypes<Rules extends Resources> =
  | (keyof Rules & string)
  | { [Type in keyof Rules]: ParentOf<Rules[Type]> }[keyof Rules];
