import type { Plain } from "src/types/Plain";

/** The person who asks, with the facts that rules look at. A fact is one value or a list. */
export type Who = {
  id: string;
  [fact: string]: Plain | Plain[];
};
