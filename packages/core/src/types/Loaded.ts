import type { Held } from "src/types/Held";
import type { Resources } from "src/types/Resources";
import type { WhoOf } from "src/types/WhoOf";

/** What is known about one person. `who` is `null` for a guest. */
export type Loaded<Rules extends Resources = Resources> = {
  who: WhoOf<Rules> | null;
  held: Held[];
};
