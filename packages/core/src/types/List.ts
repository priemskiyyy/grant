/**
 * A list that nobody has to be able to change, so one out of `as const` fits as well. `flatMap` keeps text out: it has a length and an index, too.
 */
export type List<Item> = {
  [index: number]: Item;
  length: number;
  flatMap: unknown;
};
