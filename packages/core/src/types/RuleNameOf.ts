import type { Resource } from "src/types/Resource";

/** The names of what `never` says about an action. */
export type RuleNameOf<
  One extends Resource,
  Action,
> = Action extends keyof NonNullable<One["never"]>
  ? keyof NonNullable<NonNullable<One["never"]>[Action]> & string
  : never;
