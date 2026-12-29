import type { Resources } from "src/types/Resources";
import type { Rights } from "src/types/Rights";

/** The rights of one person for one request, or the reason why nobody knows them. That is no "no", and a server says 503. */
export type Outcome<Rules extends Resources> =
  | { status: "ok"; rights: Rights<Rules> }
  | { status: "unavailable"; error: unknown };
