import { Schema } from "effect";

/** This person may do it, and not change these fields. 403. */
export class FieldLocked extends Schema.TaggedError<FieldLocked>()(
  "FieldLocked",
  { action: Schema.String, fields: Schema.Array(Schema.String) },
  { httpApiStatus: 403 },
) {}
