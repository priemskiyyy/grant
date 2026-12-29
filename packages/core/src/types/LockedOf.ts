import type { Resource } from "src/types/Resource";
import type { RowOf } from "src/types/RowOf";

/** The fields of `only`. */
export type LockedOf<One extends Resource> = keyof NonNullable<One["only"]> &
  keyof RowOf<One>;
