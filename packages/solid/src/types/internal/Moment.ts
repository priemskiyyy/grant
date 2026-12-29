import type { Rights, Status } from "@priemskiyyy/grant";
import type { RegisteredRules } from "src/types/RegisteredRules";

/** What a Grant says at one moment. Both at once, or somebody would see that the rights are there and that they allow nothing yet. */
export type Moment = { rights: Rights<RegisteredRules>; status: Status };
