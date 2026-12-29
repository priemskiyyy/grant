import { createExplain } from "@priemskiyyy/grant";
import type { resources } from "src/resources";

/** Why a button cannot be pressed, for people. A new `never` does not compile until somebody has written it down. */
export const explain = createExplain<typeof resources>({
  rights: () => "One moment",
  fields: () => "Something is missing",
  role: ({ needs }) => `Only for ${needs.join(" or ")}`,
  row: () => "This one is not yours",
  field: () => "Not this field",
  never: {
    closed: () => "It is closed",
    open: () => "Close it first",
    locked: () => "It is locked",
  },
});
