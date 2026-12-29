import type { Outcome, Resources } from "@priemskiyyy/grant";
import type { Context } from "hono";
import type { LooseEnv } from "src/types/internal/LooseEnv";
import type { Trail } from "src/types/internal/Trail";

/** What every middleware of one `hono()` shares. */
export type Desk = {
  who: (context: Context<LooseEnv>) => string | null | Promise<string | null>;
  load: (
    context: Context<LooseEnv>,
    person: string | null,
  ) => Promise<Outcome<Resources>>;
  /** What was checked before in this request, when nobody else has these names. */
  follow: (context: Context<LooseEnv>, names: string[]) => Trail;
};
