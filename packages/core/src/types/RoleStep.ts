import type { Check } from "src/types/Check";
import type { Place } from "src/types/Place";

/**
 * What one role of a person does for one question.
 *
 * - `yes`: it allows it.
 * - `ended`: `until` is over.
 * - `not known`: the code has no such role any more.
 * - `not this action`: it has other ones.
 * - `another place`: it works somewhere else.
 * - `not this row`: it works here, and none of its conditions holds.
 * - `unclear`: the object does not say enough.
 */
export type RoleStep = {
  role: string;
  on: Place;
  until?: number;
  says:
    | "yes"
    | "ended"
    | "not known"
    | "not this action"
    | "another place"
    | "not this row"
    | "unclear";
  /** One list for each way in which the role allows it. One of them is enough, and in it every check has to hold. */
  ways: Check[][];
};
