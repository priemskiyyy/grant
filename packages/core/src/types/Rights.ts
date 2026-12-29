import type { Resources } from "src/types/Resources";
import type { RightsOf } from "src/types/RightsOf";

/** What one person may do. A new object whenever something changed, and never changed itself. */
export type Rights<Rules extends Resources = Resources> = {
  [Type in keyof Rules]: RightsOf<Rules, Type>;
};
