import { Column, is } from "drizzle-orm";

type Read = {
  /** The column, or what is in its list. */
  item: Column;
  /** How many lists are around it. */
  depth: number;
};

/** A list is a class of its own in Drizzle 0, and a number of dimensions in Drizzle 1. */
export const readType = (column: Column): Read => {
  if ("baseColumn" in column && is(column.baseColumn, Column)) {
    const { item, depth } = readType(column.baseColumn);

    return { item, depth: depth + 1 };
  }

  if ("dimensions" in column && typeof column.dimensions === "number") {
    return { item: column, depth: column.dimensions };
  }

  return { item: column, depth: 0 };
};
