/**
 * How the loading goes. The rights themselves say what is known: after a failure, what was known before stays known.
 *
 * - `idle`: nobody was named yet.
 * - `failed`: the last try did not work, and another one follows by itself. `hasRights` says whether older ones are shown.
 */
export type Status =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready" }
  | { status: "failed"; error: unknown; hasRights: boolean };
