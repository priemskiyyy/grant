/** A sentence for each reason of a decision, by its `because`. Each is a function, so that it is asked for in the language of now. */
export type Words<
  Rule extends string = string,
  RoleName extends string = string,
> = {
  /** Nobody knows yet: the rights are not loaded, or could not be loaded. */
  rights: () => string;
  /** Nobody knows, because the object came without these fields. That is a bug, so say so. */
  fields: (decision: { fields: string[] }) => string;
  /** No role of theirs does this here. `needs` are the roles that do. */
  role: (decision: { needs: RoleName[] }) => string;
  /** A role of theirs does this here, and not to this one. */
  row: () => string;
  /** They may do it, and not to these fields. */
  field: (decision: { fields: string[] }) => string;
  /** Forbidden for everybody. One sentence for each name under `never`. */
  never: { [Name in Rule]: () => string };
};
