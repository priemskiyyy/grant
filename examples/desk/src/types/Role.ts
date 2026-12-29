import type { HeldOf } from "@priemskiyyy/grant";
import type { resources } from "src/resources";

/** One role of somebody, as it is written into the database. The names of it are the ones in the rules. */
export type Role = HeldOf<typeof resources>;
