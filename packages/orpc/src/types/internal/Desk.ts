import type { Outcome, Resources } from "@priemskiyyy/grant";
import type { LooseCall } from "src/types/internal/LooseCall";
import type { LooseContext } from "src/types/internal/LooseContext";
import type { Trail } from "src/types/internal/Trail";

/** What every middleware of one `orpc()` shares. */
export type Desk = {
  who: (context: LooseContext) => string | null | Promise<string | null>;
  load: (call: LooseCall, person: string | null) => Promise<Outcome<Resources>>;
  /** What was checked before, with these names on top. */
  follow: (call: LooseCall, names: string[]) => Trail;
  /** What has to be in the next context, so that the next check finds it. */
  hand: (trail: Trail) => LooseContext;
};
