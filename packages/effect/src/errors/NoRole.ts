import { Schema } from "effect";

/** No role of this person does this here. They may read it. 403. */
export class NoRole extends Schema.TaggedError<NoRole>()(
  "NoRole",
  { action: Schema.String },
  { httpApiStatus: 403 },
) {}
