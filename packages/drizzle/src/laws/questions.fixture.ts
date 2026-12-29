import type { Leaf, Plain } from "@priemskiyyy/grant";

type Asked = { field: string; op: "is" | "has"; values: Plain[] };

/** One question for each value. */
export const askFor = ({ field, op, values }: Asked): Leaf[] =>
  values.map((value) => ({ field, op, value }));

/** Both limits for each number. */
export const askLimits = (field: string, values: number[]): Leaf[] =>
  values.flatMap((value) => [
    { field, op: "lte", value },
    { field, op: "gte", value },
  ]);
