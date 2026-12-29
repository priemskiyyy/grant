import { GrantError } from "@priemskiyyy/grant";
import { Column, is } from "drizzle-orm";
import { findPostgresKind } from "src/postgres/findPostgresKind";
import { findSqliteKind } from "src/sqlite/findSqliteKind";
import type { Kind } from "src/types/Kind";

/** How the column of a field is compared. */
export const findKind = (field: string, column: unknown): Kind => {
  if (!is(column, Column)) {
    throw new GrantError(
      "bad resources",
      `a rule looks at "${field}", and there is no column for it. Give drizzle() an object with all of them: { ...getTableColumns(table), ${field}: other.${field} }.`,
    );
  }

  if (column.columnType.startsWith("Pg")) {
    return findPostgresKind(field, column);
  }

  if (column.columnType.startsWith("SQLite")) {
    return findSqliteKind(field, column);
  }

  throw new GrantError(
    "bad resources",
    `the column for "${field}" is a ${column.columnType}. drizzle() knows Postgres and SQLite.`,
  );
};
