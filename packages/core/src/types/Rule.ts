import type { Where } from "src/types/Where";

/** When a role may do something. One of the list has to hold. */
export type Rule<Row, Me> = "always" | Where<Row, Me> | Where<Row, Me>[];
