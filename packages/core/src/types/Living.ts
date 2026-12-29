import type { Person } from "src/types/Person";
import type { Resources } from "src/types/Resources";
import type { Rights } from "src/types/Rights";
import type { Status } from "src/types/Status";

/** Everything about the living one at one moment. */
export type Living<Rules extends Resources> = {
  rights: Rights<Rules>;
  status: Status;
  who: string | null;
  known: { revision: number; person: Person } | null;
  failures: number;
};
