import type { Column } from "drizzle-orm";
import { createJson } from "src/postgres/createJson";
import { createJsonList } from "src/postgres/createJsonList";
import { createList } from "src/postgres/createList";
import { createScalar } from "src/postgres/createScalar";
import { readEnum } from "src/postgres/readEnum";
import { readType } from "src/postgres/readType";
import { TYPES } from "src/postgres/TYPES";
import type { Kind } from "src/types/Kind";
import { createKind } from "src/utils/createKind";
import { createOwn } from "src/utils/createOwn";
import { refuse } from "src/utils/refuse";

const ONLY_NULL =
  "Only null can be compared there, because the code and the database would not say the same. See the README for the types that work.";

/** A column whose type is your own says itself what it is in the database. */
const createOwnKind = ({
  column,
  item,
  type,
}: {
  column: Column;
  item: Column;
  type: string;
}): Partial<Kind> => {
  if (type === "json" || type === "jsonb") {
    return createJson(column, type);
  }

  const known = TYPES[type];

  if (known === undefined) {
    return {};
  }

  return createOwn(item, createScalar(column, known));
};

/** How a column of Postgres is compared. */
export const findPostgresKind = (field: string, column: Column): Kind => {
  const { item, depth } = readType(column);
  const { columnType } = item;

  const create = (known: Partial<Kind>, advice: string) =>
    createKind(column, refuse(field, columnType, advice), known);

  if (columnType === "PgJsonb" && depth === 0) {
    return create(
      createJsonList(column),
      "In JSON, only a list can be asked for what it has. Give the value a column of its own.",
    );
  }

  if (columnType === "PgCustomColumn" && depth === 0) {
    const [name = ""] = item.getSQLType().toLowerCase().split("(");

    return create(
      createOwnKind({ column, item, type: name.trim() }),
      "Of an own type, only text, varchar, uuid, smallint and integer are known, and only whether they are equal.",
    );
  }

  if (columnType === "PgJson" && depth === 0) {
    return create(createJson(column, "json"), ONLY_NULL);
  }

  const type = readEnum(item) ?? TYPES[columnType];

  if (type === undefined || depth > 1 || (depth === 1 && !type.isListable)) {
    return create({}, ONLY_NULL);
  }

  if (depth === 1) {
    return create(
      createList(column, type),
      "It is a list, so ask what it has.",
    );
  }

  return create(
    createScalar(column, type),
    "It is one value and no list, and only numbers have a limit.",
  );
};
