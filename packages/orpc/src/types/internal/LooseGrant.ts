import type { Outcome, Resources } from "@priemskiyyy/grant";

/** The part of a Grant that a request needs, for rules that nobody knows here. */
export type LooseGrant = {
  for: (
    who: string | null,
    options: { signal?: AbortSignal },
  ) => Promise<Outcome<Resources>>;
};
