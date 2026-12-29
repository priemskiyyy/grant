import type { Column, SQLWrapper } from "drizzle-orm";
import { createJsonText } from "src/sqlite/createJsonText";
import { createBoolean } from "src/sqlite/createBoolean";
import { createJsonList } from "src/sqlite/createJsonList";
import { createNumber } from "src/sqlite/createNumber";
import { createText } from "src/sqlite/createText";
import type { ComparedKind } from "src/types/ComparedKind";
import type { Kind } from "src/types/Kind";
import { createKind } from "src/utils/createKind";
import { createOwn } from "src/utils/createOwn";
import { refuse } from "src/utils/refuse";

/** By the name of the class in Drizzle. */
const TYPES: { [column: string]: (column: SQLWrapper) => Partial<Kind> } = {
  SQLiteText: createText,
  SQLiteInteger: createNumber,
  SQLiteReal: createNumber,
  SQLiteNumericNumber: createNumber,
  SQLiteBoolean: createBoolean,
  SQLiteTextJson: createJsonList,
  SQLiteBlobJson: createJsonText,
};

/** What a column of an own type may be in the database. */
const OWN_TYPES: { [name: string]: (column: SQLWrapper) => ComparedKind } = {
  text: createText,
  integer: createNumber,
};

/** How a column of SQLite or D1 is compared. */
export const findSqliteKind = (field: string, column: Column): Kind => {
  const { columnType } = column;

  if (columnType === "SQLiteCustomColumn") {
    const [name = ""] = column.getSQLType().toLowerCase().split("(");
    const createType = OWN_TYPES[name.trim()];

    return createKind(
      column,
      refuse(
        field,
        columnType,
        "Of an own type, only text and integer are known, and only whether they are equal.",
      ),
      createType === undefined ? {} : createOwn(column, createType(column)),
    );
  }

  return createKind(
    column,
    refuse(
      field,
      columnType,
      "It cannot be compared like this, because the code and the database would not say the same. See the README for the types that work.",
    ),
    TYPES[columnType]?.(column) ?? {},
  );
};
