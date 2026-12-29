import type { Loaded } from "src/types/Loaded";
import type { Resources } from "src/types/Resources";

/** What an adapter answers. A higher `revision` is newer, such as a counter that your database raises with every change of roles. */
export type AdapterAnswer<Rules extends Resources = Resources> =
  Loaded<Rules> & { revision: number };
