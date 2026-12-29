/** Every name that one of several contexts can have, such as the one of a guest and the one of somebody with a session. */
type NamesIn<Context> = Context extends unknown ? keyof Context : never;

/** The names under which your context or this package keeps something else. */
export type Taken<Context> =
  | (string extends NamesIn<Context> ? never : NamesIn<Context>)
  | "rights"
  | "changes";
