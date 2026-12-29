import type { Adapter } from "src/types/Adapter";
import type { Loaded } from "src/types/Loaded";
import type { Resources } from "src/types/Resources";

/** A server in your hands. */
export type MockAdapter<Rules extends Resources> = {
  adapter: Adapter<Rules>;
  /** Who was loaded so far, one entry for each time. */
  asked: string[];
  /** From now on the server knows this. Everybody who listens hears that something changed. */
  change: (loaded: Loaded<Rules>) => void;
  /** From now on every load fails, until the next `change`. Nobody is told, like in reality. */
  fail: (error?: unknown) => void;
  /** Loads wait, until `resume` is called. */
  pause: () => void;
  resume: () => void;
  isListening: () => boolean;
};
