import type { Grant, Resources } from "@priemskiyyy/grant";
import type { Preview } from "src/types/Preview";

export type RecorderOptions<Rules extends Resources> = {
  grant: Grant<Rules>;
  /** With it, the inspector has buttons to see the screen as somebody else. */
  preview?: Preview<Rules> | null;
  /** How many answers and how many changes stay. 500 without it. */
  length?: number;
  /** The clock. `Date.now` without it. */
  now?: () => number;
};
