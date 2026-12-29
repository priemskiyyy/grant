import fc from "fast-check";
import type { Thing } from "src/laws/thing.fixture";

const FIELDS = [
  "id",
  "team",
  "parents",
  "owner",
  "state",
  "size",
  "isLocked",
] satisfies (keyof Thing)[];

/** What a select forgot, or what a driver without types makes of it. */
const listSpoiled = (value: unknown): unknown[] => {
  const spoiled: unknown[] = [undefined];

  if (typeof value === "number") {
    spoiled.push(`${value}`, BigInt(value), NaN);
  }

  if (typeof value === "boolean") {
    spoiled.push(value ? 1 : 0, `${value}`);
  }

  if (Array.isArray(value)) {
    spoiled.push(JSON.stringify(value));
  }

  return spoiled;
};

export const spoilers = fc
  .record({ field: fc.constantFrom(...FIELDS), at: fc.nat() })
  .map(({ field, at }) => (row: Thing): Thing => {
    const ways = listSpoiled(row[field]);

    return { ...row, [field]: ways[at % ways.length] };
  });
