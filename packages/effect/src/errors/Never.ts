import { Schema } from "effect";

/** Forbidden for everybody. `rule` is the name that you gave it. 403. */
export class Never extends Schema.TaggedError<Never>()(
  "Never",
  { action: Schema.String, rule: Schema.String },
  { httpApiStatus: 403 },
) {}
