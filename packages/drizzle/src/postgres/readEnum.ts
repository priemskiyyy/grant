import type { Column } from "drizzle-orm";
import { createText } from "src/postgres/createText";
import type { PostgresType } from "src/types/PostgresType";

/** What `pgEnum` gives to its columns. Drizzle has no type for it that both versions share. */
type Enum = { enumName: string; enumValues: string[]; schema?: unknown };

const isEnum = (value: unknown): value is Enum =>
  typeof value === "function" && "enumName" in value;

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;

/** The type of an enum, with its own name, or null when the column is none. */
export const readEnum = (column: Column): PostgresType | null => {
  if (!("enum" in column) || !isEnum(column.enum)) {
    return null;
  }

  const { enumName, enumValues, schema } = column.enum;
  const names = typeof schema === "string" ? [schema, enumName] : [enumName];

  // Postgres stops at a value that is not in the enum.
  return createText(names.map(quote).join("."), (value) =>
    enumValues.includes(value),
  );
};
