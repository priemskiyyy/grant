import type { List } from "src/types/List";
import type { Plain } from "src/types/Plain";

/** What the type of a person has to look like. Every fact is plain, or a list of what is plain. */
export type Facts<Me> = { id: string } & {
  [Name in keyof Me]: Plain | List<Plain> | undefined;
};
