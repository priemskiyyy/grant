import type { ObservableValue } from "@priemskiyyy/grant";
import type { Inspected } from "src/types/Inspected";
import type { Pretender } from "src/types/Pretender";
import type { Recording } from "src/types/Recording";

/** Remembers what a Grant said. `subscribe` calls after the work of the moment is done, so a screen that draws itself is not disturbed. */
export type Recorder = ObservableValue<Recording> & {
  grant: Inspected;
  preview: Pretender | null;
  /** Forgets the answers and the changes. */
  clear: () => void;
  /** Hears nothing any more. What it has stays readable. */
  stop: () => void;
};
