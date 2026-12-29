import { Schema } from "effect";

/** A role of this person does this, and not with this object. 403. */
export class NotThisRow extends Schema.TaggedError<NotThisRow>()(
  "NotThisRow",
  { action: Schema.String },
  { httpApiStatus: 403 },
) {}
