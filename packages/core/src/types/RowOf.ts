import type { Resource } from "src/types/Resource";

/** The type that you gave to `resource`. */
export type RowOf<One extends Resource> = NonNullable<One["row"]>;
