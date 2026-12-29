import type { Kept } from "src/types/Kept";
import type { Tree } from "src/types/Tree";

/** What one role of a person gives for one action: the objects that it works on, and its rule about them. The same role has the same `rule`, one object for all of its places. */
export type Claim = { held: Kept; here: Tree; rule: Tree };
