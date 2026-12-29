/**
 * What the programmer did wrong. A person who may not do something is no mistake of this kind: that is an answer.
 *
 * - `"bad resources"`: a rule that cannot mean anything, such as an action of a role that is not in `can`.
 * - `"bad rights"`: what came from the adapter, or was given to `with`, does not say who holds what.
 * - `"not loaded"`: the rights were asked for something that needs an answer, before they were there.
 * - `"bad object"`: a server has to say yes or no, and its object came without a field that a rule looks at.
 * - `"name taken"`: a server hands on what it found, and there is something else under this name.
 */
export type GrantErrorCode =
  "bad resources" | "bad rights" | "not loaded" | "bad object" | "name taken";
