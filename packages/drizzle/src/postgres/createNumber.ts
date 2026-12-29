import { castTo } from "src/postgres/castTo";
import type { Cast } from "src/types/Cast";
import type { Codec } from "src/types/Codec";
import type { PostgresType } from "src/types/PostgresType";
import type { Value } from "src/types/Value";
import { isNumber } from "src/utils/isNumber";

type Options = {
  /** How a column becomes the number that the driver reads. */
  cast: Cast;
  /** For whole numbers: their type, and the largest one. */
  whole?: { type: string; most: number };
};

// They can stand in a column, and the code says nothing sure about them.
const UNCLEAR = ["NaN", "Infinity", "-Infinity"];

/** Whether the number of the code is this number of the database, and no other one. */
const isExact = (value: number) => Number.isSafeInteger(value);

const createWhole = ({ type, most }: NonNullable<Options["whole"]>): Codec => ({
  type,
  cast: castTo(),
  keep: (values) =>
    values
      .filter(isNumber)
      .filter((value) => isExact(value) && value >= -most - 1 && value <= most),
});

/** A type whose values are numbers for the code. */
export const createNumber = ({ cast, whole }: Options): PostgresType => {
  const createReal = (keep: (values: Value[]) => Value[]): Codec => ({
    type: "float8",
    cast,
    keep,
  });

  const no = createReal((values) => [...values.filter(isNumber), ...UNCLEAR]);

  if (whole === undefined) {
    return {
      of: "number",
      yes: [createReal((values) => values.filter(isNumber))],
      no,
      order: "real",
      isListable: true,
    };
  }

  return {
    of: "number",
    yes: [
      createWhole(whole),
      // The driver rounds a large number, so several of the database are one for the code.
      createReal((values) =>
        values
          .filter(isNumber)
          .filter((value) => Number.isInteger(value) && !isExact(value)),
      ),
    ],
    no,
    order: "whole",
    isListable: true,
  };
};
