import { castTo } from "src/postgres/castTo";
import type { Codec } from "src/types/Codec";
import type { PostgresType } from "src/types/PostgresType";

const codec: Codec = {
  type: "boolean",
  cast: castTo(),
  keep: (values) => values.filter((value) => typeof value === "boolean"),
};

export const BOOLEAN: PostgresType = {
  of: "boolean",
  yes: [codec],
  no: codec,
  order: "none",
  isListable: true,
};
