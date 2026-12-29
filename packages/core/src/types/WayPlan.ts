/** How a parent is found: `is` for a field with its id, `has` for one with the list of all ancestors. A shared one says who else has the object, and nothing about where it is. */
export type WayPlan = { field: string; op: "is" | "has"; isShared: boolean };
