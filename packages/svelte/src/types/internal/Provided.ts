import type { Grant, Rights, Status } from "@priemskiyyy/grant";
import type { RegisteredRules } from "../RegisteredRules.js";

/** What a provider hands down. `first` is what a server draws, and what its page says while it wakes up. */
export type Provided = {
  /** The one of now, because a provider can get another one. */
  getGrant: () => Grant<RegisteredRules>;
  isAwake: () => boolean;
  first: { rights: Rights<RegisteredRules>; status: Status };
};
