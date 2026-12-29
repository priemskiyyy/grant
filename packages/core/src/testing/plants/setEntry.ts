/** The same Map with one other entry, or without it when the value is `null`. */
export const setEntry = <Value>(
  map: Map<string, Value>,
  key: string,
  value: Value | null,
): Map<string, Value> => {
  const next = new Map(map);

  if (value === null) {
    next.delete(key);
  } else {
    next.set(key, value);
  }

  return next;
};
