import { isWellFormed } from "src/utils/isWellFormed";

/** Text that a column can have. Postgres refuses a zero in it, and Node reads a text of SQLite only up to the first one. */
export const isKeepable = (value: string): boolean =>
  isWellFormed(value) && !value.includes("\0");
