import type { AdapterAnswer } from "src/types/AdapterAnswer";
import type { Listen } from "src/types/Listen";
import type { Resources } from "src/types/Resources";

/**
 * Where the roles come from. It only says that something changed, and Grant asks what.
 *
 * @example
 * ```ts
 * const adapter: Adapter<typeof resources> = {
 *   load: async ({ who, signal }) => api.rights(who, { signal }),
 *   listen: ({ who, changed }) => socket.on(`rights:${who}`, changed),
 * };
 * ```
 */
export type Adapter<Rules extends Resources = Resources> = {
  /** Everything about one person. When it fails, what was known stays, and Grant asks again a little later. */
  load: (ask: {
    who: string;
    signal: AbortSignal;
  }) => Promise<AdapterAnswer<Rules>>;
  /** What says that something changed. Without it, only `grant.refresh()` loads again. */
  listen?: Listen;
};
