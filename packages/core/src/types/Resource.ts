import type { Who } from "src/types/Who";

/** One kind of object with its rules. `row` and `me` are never there: they carry the types that you gave to `resource`. */
export type Resource<
  Row = unknown,
  Me = Who,
  Action extends string = string,
  Roles extends object = object,
  Never extends object = object,
  Inside extends object = object,
  Only extends object = object,
> = {
  can: Action[];
  roles: Roles;
  never?: Never;
  inside?: Inside;
  only?: Only;
  row?: Row;
  // Written out, so that the type of a person may be an `interface`.
  me?: { [Name in keyof Me]: Me[Name] };
};
