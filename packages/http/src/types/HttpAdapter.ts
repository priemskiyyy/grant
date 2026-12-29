import type { Adapter, Listen } from "@priemskiyyy/grant";

/** An `Adapter` for every Grant. What comes over a network has no type before somebody read it, and Grant reads it before it shows anything: `never` fits all rules, and promises nothing about yours. */
export type HttpAdapter = {
  load: (ask: Parameters<Adapter["load"]>[0]) => Promise<never>;
  /** Missing without a signal. */
  listen?: Listen;
};
