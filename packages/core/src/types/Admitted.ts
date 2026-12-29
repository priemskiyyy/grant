import type { Resources } from "src/types/Resources";
import type { Rights } from "src/types/Rights";

/** They may. The object was found, and the rights are known. */
export type Admitted<Rules extends Resources, Row> = {
  status: "yes";
  row: Row;
  rights: Rights<Rules>;
};
