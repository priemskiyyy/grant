import type { LooseContext } from "src/types/internal/LooseContext";

/** What oRPC gives a middleware, as far as it is needed here. */
export type LooseCall = {
  context: LooseContext;
  /** A new one for every call, and the same one for each middleware in it. */
  errors?: unknown;
  signal?: AbortSignal;
  next: (options: { context: LooseContext }) => unknown;
};
