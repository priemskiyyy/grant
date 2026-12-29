/**
 * A value that changes, and tells you that it did. A listener gets nothing: it reads the newest value with `get`.
 *
 * @example
 * ```ts
 * const stop = grant.rights.subscribe(() => console.log(grant.rights.get()));
 * ```
 */
export type ObservableValue<Value> = {
  /** The same object until something changed, and a new one after it. */
  get: () => Value;
  subscribe: (listener: () => void) => () => void;
};
