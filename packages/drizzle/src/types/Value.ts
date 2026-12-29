import type { Plain } from "@priemskiyyy/grant";

/** What a rule compares, without null, which every column compares in the same way. */
export type Value = Exclude<Plain, null>;
