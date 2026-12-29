import type { Codec } from "src/types/Codec";

/** A type of Postgres. `yes` finds with an index, and `no` is sure about every value that the column can have. */
export type PostgresType = {
  of: "string" | "number" | "boolean";
  yes: Codec[];
  no: Codec;
  /** Only numbers have an order that is the same everywhere. */
  order: "whole" | "real" | "none";
  isListable: boolean;
};
