import type { Grant, Loaded } from "@priemskiyyy/grant";
import type { PropsWithChildren } from "react";
import type { RegisteredRules } from "src/types/RegisteredRules";

export type GrantProviderProps = PropsWithChildren<{
  grant: Grant<RegisteredRules>;
  /** What a server loaded for whoever asks, so that its page has the right buttons. Only the first one counts. */
  loaded?: Loaded<RegisteredRules>;
}>;
