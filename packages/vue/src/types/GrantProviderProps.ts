import type { Grant, Loaded } from "@priemskiyyy/grant";
import type { RegisteredRules } from "src/types/RegisteredRules";

export type GrantProviderProps = {
  grant: Grant<RegisteredRules>;
  /** What a server loaded for whoever asks, so that its page has the right buttons. Only the first one counts. */
  loaded?: Loaded<RegisteredRules> | undefined;
};
