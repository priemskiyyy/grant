import type { Plan } from "src/types/Plan";
import { isString } from "src/utils/isString";
import { unique } from "src/utils/unique";

/** What an object is inside of, by its own fields: every parent with its type and all its ids. */
export const listParents = (
  { ways }: Plan,
  row: object,
): { type: string; ids: string[] }[] =>
  [...ways].map(([type, found]) => ({
    type,
    ids: unique(
      found.flatMap(({ field }) => {
        const value: unknown = Reflect.get(row, field);

        return [value].flat().filter(isString);
      }),
    ),
  }));
