import { Schema } from "effect";

/**
 * It is not there, or this person may not read it. Nobody can tell which. 404.
 *
 * Give `needs` what your query found, also when that is `null`. An own error for "not found" would say to everybody else that there is something.
 */
export class Hidden extends Schema.TaggedError<Hidden>()(
  "Hidden",
  {},
  { httpApiStatus: 404 },
) {}
