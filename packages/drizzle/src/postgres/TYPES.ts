import { BOOLEAN } from "src/postgres/BOOLEAN";
import { castTo } from "src/postgres/castTo";
import { createNumber } from "src/postgres/createNumber";
import { createText } from "src/postgres/createText";
import { toFloat } from "src/postgres/toFloat";
import type { PostgresType } from "src/types/PostgresType";

// As Postgres writes it. Another spelling of the same id is another text for the code.
const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/;

const text = createText("text");
const varchar = createText("varchar");
const uuid = createText("uuid", (value) => UUID.test(value));

const smallint = createNumber({
  cast: castTo("float8"),
  whole: { type: "smallint", most: 32_767 },
});

const integer = createNumber({
  cast: castTo("float8"),
  whole: { type: "integer", most: 2_147_483_647 },
});

const bigint = createNumber({
  cast: castTo("float8"),
  whole: { type: "bigint", most: Number.MAX_SAFE_INTEGER },
});

/** A number that is read as text, such as `"10.00"`. No index helps. */
const written: PostgresType = {
  ...text,
  yes: text.yes.map((codec) => ({ ...codec, cast: castTo("text") })),
  no: { ...text.no, cast: castTo("text") },
  // Some drivers read the numbers of a list as numbers, and then the zeros are gone.
  isListable: false,
};

/** By the name of the class in Drizzle, or of the type in Postgres. */
export const TYPES: { [column: string]: PostgresType } = {
  PgText: text,
  PgVarchar: varchar,
  PgUUID: uuid,
  PgBoolean: BOOLEAN,
  PgSmallInt: smallint,
  PgSmallSerial: smallint,
  PgInteger: integer,
  PgSerial: integer,
  PgBigInt53: bigint,
  PgBigSerial53: bigint,
  PgBigIntString: written,
  PgDoublePrecision: createNumber({ cast: castTo() }),
  // The driver reads the text of it. `0.1` is another number when Postgres makes it larger.
  PgReal: createNumber({ cast: castTo("text", "float8") }),
  PgNumericNumber: createNumber({ cast: toFloat }),
  PgNumeric: written,

  // A column of an own type says itself what it is in the database.
  text,
  varchar,
  "character varying": varchar,
  uuid,
  smallint,
  int2: smallint,
  integer,
  int: integer,
  int4: integer,
};
