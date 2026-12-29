import type { Resources } from "src/types/Resources";
import type { WhoOf } from "src/types/WhoOf";

/** The person of a test. Without one it is somebody with an id, unless your rules look at more facts than that. */
export type WhoOption<Rules extends Resources> =
  { id: string } extends WhoOf<Rules>
    ? { who?: WhoOf<Rules> }
    : { who: WhoOf<Rules> };
