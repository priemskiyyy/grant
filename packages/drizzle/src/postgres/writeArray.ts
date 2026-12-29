import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { Value } from "src/types/Value";

const quote = (item: Value) =>
  `"${`${item}`.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;

/** A list of values. It is one text, so every driver sends it in the same way, and a thousand teams are one parameter. */
export const writeArray = (items: Value[], type: string): SQL => {
  const text = `{${items.map(quote).join(",")}}`;

  return sql`${text}::text::${sql.raw(type)}[]`;
};
