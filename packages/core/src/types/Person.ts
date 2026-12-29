import type { Kept } from "src/types/Kept";
import type { Who } from "src/types/Who";

/** What is known about one person, read and checked. */
export type Person = { who: Who | null; held: Kept[] };
