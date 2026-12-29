/** The same list with something else in one place. */
export const replaceAt = <Item>(
  items: Item[],
  at: number,
  replacement: Item[],
): Item[] => [...items.slice(0, at), ...replacement, ...items.slice(at + 1)];
