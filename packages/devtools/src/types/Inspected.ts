import type { Grant, Resources } from "@priemskiyyy/grant";

/** The part of a Grant that is looked at. Nothing here asks a question, so looking changes nothing. */
export type Inspected = Pick<
  Grant<Resources>,
  "diagnostics" | "answers" | "refresh" | "unknown"
> & { list: () => { roles: string[] }[] };
