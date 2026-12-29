import type { Context } from "hono";
import type { LooseEnv } from "src/types/internal/LooseEnv";
import type { LooseGrant } from "src/types/internal/LooseGrant";

export type LooseOptions = {
  grant: LooseGrant;
  who: (context: Context<LooseEnv>) => string | null | Promise<string | null>;
};
