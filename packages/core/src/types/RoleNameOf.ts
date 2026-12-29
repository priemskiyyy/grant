import type { Resource } from "src/types/Resource";

/** The roles that somebody can get. Everybody is `anyone` already. */
export type RoleNameOf<One extends Resource> = Exclude<
  keyof One["roles"] & string,
  "anyone"
>;
