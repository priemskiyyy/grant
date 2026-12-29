import type { Column } from "drizzle-orm";
import type { ComparedKind } from "src/types/ComparedKind";
import type { Value } from "src/types/Value";

const isValue = (value: unknown): value is Value =>
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean";

/** A column of an own type, such as an id with a prefix that the database keeps without it. Values are compared as the database keeps them. */
export const createOwn = (
  column: Column,
  { equals, differs }: ComparedKind,
): ComparedKind => {
  const encode = (values: Value[]) =>
    values.flatMap((value) => {
      // Drizzle leaves this one open.
      const encoded: unknown = column.mapToDriverValue(value);

      if (!isValue(encoded)) {
        return [];
      }

      return [encoded];
    });

  return {
    equals: (values) => equals(encode(values)),

    differs: (values) => {
      const encoded = encode(values);

      return encoded.length === values.length && differs(encoded);
    },
  };
};
