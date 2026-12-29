import type { Grant, Loaded } from "@priemskiyyy/grant";
import type { Snippet } from "svelte";
import type { RegisteredRules } from "./RegisteredRules.js";

export type GrantProviderProps = {
  grant: Grant<RegisteredRules>;
  /** What a server loaded for whoever asks, so that its page has the right buttons. Only the first one counts. */
  loaded?: Loaded<RegisteredRules> | undefined;
  children?: Snippet;
};
