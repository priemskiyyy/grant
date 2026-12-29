/** Parts of a list, because D1 takes a hundred parameters. */
export const chunk = <Item>(items: Item[], size: number): Item[][] => {
  if (items.length <= size) {
    return [items];
  }

  return [items.slice(0, size), ...chunk(items.slice(size), size)];
};
