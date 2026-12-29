import { castTo } from "src/postgres/castTo";
import type { Codec } from "src/types/Codec";
import type { PostgresType } from "src/types/PostgresType";
import { isText } from "src/utils/isText";
import { isKeepable } from "src/utils/isKeepable";

/** A type whose values are text for the code. `isPossible` says which text such a column can have at all, because Postgres stops at any other. */
export const createText = (
  type: string,
  isPossible: (value: string) => boolean = () => true,
): PostgresType => {
  const codec: Codec = {
    type,
    cast: castTo(),
    keep: (values) =>
      values
        .filter(isText)
        .filter((value) => isKeepable(value) && isPossible(value)),
  };

  return {
    of: "string",
    yes: [codec],
    no: codec,
    order: "none",
    isListable: true,
  };
};
