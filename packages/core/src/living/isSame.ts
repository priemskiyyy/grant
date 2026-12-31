import { isRecord } from "src/utils/isRecord";

/** Only of a plain object the fields say everything. Two sets have none, and are not the same. */
const isPlainRecord = (
  value: unknown,
): value is { [name: string]: unknown } => {
  if (!isRecord(value)) {
    return false;
  }

  const prototype: unknown = Object.getPrototypeOf(value);

  // Another realm, such as the one of `fetch` in a test with Jest, has an `Object.prototype` of its own.
  return prototype === null || Object.getPrototypeOf(prototype) === null;
};

/**
 * Whether two answers say the same. Each one is a new object, so a screen that compares them by themselves draws itself for nothing, or for ever.
 *
 * Lists and plain objects are the same when everything in them is. For everything else it is `Object.is`.
 *
 * @example
 * ```ts
 * isSame(rights.folder.read(one), rights.folder.read(other)); // both say yes
 * ```
 */
export const isSame = (one: unknown, other: unknown): boolean => {
  if (Array.isArray(one) && Array.isArray(other)) {
    return (
      one.length === other.length &&
      one.every((item: unknown, index) => isSame(item, other[index]))
    );
  }

  if (isPlainRecord(one) && isPlainRecord(other)) {
    const names = Object.keys(one);

    return (
      names.length === Object.keys(other).length &&
      names.every(
        (name) => Object.hasOwn(other, name) && isSame(one[name], other[name]),
      )
    );
  }

  return Object.is(one, other);
};
