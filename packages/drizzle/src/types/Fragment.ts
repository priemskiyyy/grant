import type { SQL } from "drizzle-orm";

/** A piece of a query, or what is known without one. */
export type Fragment = SQL | boolean;
