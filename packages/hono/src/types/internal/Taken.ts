import type { Env } from "hono";

/** Every name that one of several kinds of variables can have, such as those of a guest and those of somebody with a session. */
type NamesIn<Variables> = Variables extends unknown ? keyof Variables : never;

/** The names under which your app or this package keeps something else. A plain `Context` says none, so then only the first request can tell. */
export type Taken<TEnv extends Env> =
  | (string extends NamesIn<NonNullable<TEnv["Variables"]>>
      ? never
      : NamesIn<NonNullable<TEnv["Variables"]>>)
  | "rights"
  | "changes";
