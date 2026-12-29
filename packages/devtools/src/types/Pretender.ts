import type { Held } from "@priemskiyyy/grant";
import type { Preview } from "src/types/Preview";

/** What an inspector does with a preview. */
export type Pretender = Pick<Preview, "stop" | "seen"> & {
  /** A method, so that the preview of an app with its own names fits. An inspector takes its names from the rules of that app. */
  see(...held: Held[]): void;
};
