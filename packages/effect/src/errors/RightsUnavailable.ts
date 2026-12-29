import { Schema } from "effect";

/**
 * The rights could not be loaded. That is no "no", so try again. 503.
 *
 * `cause` is for your log, and never sent to anybody.
 */
export class RightsUnavailable extends Schema.TaggedError<RightsUnavailable>()(
  "RightsUnavailable",
  {},
  { httpApiStatus: 503 },
) {
  override cause?: unknown;
}
