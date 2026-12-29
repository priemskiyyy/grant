import type { Decision } from "src/types/Decision";

/** One answer that was given. It has ids and no content, so it may go into a log. */
export type Answer = {
  who: string | null;
  /** Such as `"folder.delete"`. */
  action: string;
  /** The id of the object, or `null` when there is none yet. */
  on: string | null;
  decision: Decision;
};
