import type { Grant, Rights, Status } from "@priemskiyyy/grant";
import type { RegisteredRules } from "src/types/RegisteredRules";

/** What a provider hands down. `first` is what a server draws, and what its page says while it wakes up. */
export type Provided = {
  grant: Grant<RegisteredRules>;
  first: { rights: Rights<RegisteredRules>; status: Status };
};
