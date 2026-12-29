import type { Unknown } from "src/types/Unknown";
import type { Yes } from "src/types/Yes";

/**
 * Whether somebody would give more than they have.
 *
 * - `more than yours`: `actions` names what they do not have, such as `"doc.change"`, or `"ticket.note:read"` for a field.
 * - `longer than yours`: they have it, and only until then.
 */
export type Give<Field extends string = string> =
  | Yes
  | Unknown<Field>
  | { status: "no"; because: "more than yours"; actions: string[] }
  | { status: "no"; because: "longer than yours"; until: number };
