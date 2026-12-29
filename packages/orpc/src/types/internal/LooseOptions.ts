import type { LooseContext } from "src/types/internal/LooseContext";
import type { LooseGrant } from "src/types/internal/LooseGrant";

export type LooseOptions = {
  grant: LooseGrant;
  who: (context: LooseContext) => string | null | Promise<string | null>;
};
