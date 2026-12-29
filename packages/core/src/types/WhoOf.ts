import type { Resource } from "src/types/Resource";
import type { Resources } from "src/types/Resources";
import type { Who } from "src/types/Who";

type MeOf<One extends Resource> = (me: NonNullable<One["me"]>) => void;

/** The facts that all your rules together look at. */
export type WhoOf<Rules extends Resources> = {
  [Type in keyof Rules]: MeOf<Rules[Type]>;
}[keyof Rules] extends (me: infer Me) => void
  ? Me
  : Who;
