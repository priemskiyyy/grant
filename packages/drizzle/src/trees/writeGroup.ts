import type { Plain } from "@priemskiyyy/grant";
import { joinAll } from "src/trees/joinAll";
import type { Fragment } from "src/types/Fragment";
import type { Group } from "src/types/Group";
import type { Kind } from "src/types/Kind";
import type { Wanted } from "src/types/Wanted";
import { isValue } from "src/utils/isValue";

const writeIs = (kind: Kind, given: Plain[], wanted: Wanted): Fragment => {
  const values = [...new Set(given)].filter(isValue);
  const hasNull = given.includes(null);

  if (wanted === "yes") {
    return joinAll("or", [
      hasNull && kind.isNull,
      values.length > 0 && kind.equals(values),
    ]);
  }

  if (hasNull) {
    return joinAll("and", [
      kind.isThere,
      values.length === 0 || kind.differs(values),
    ]);
  }

  return joinAll("or", [kind.isNull, kind.differs(values)]);
};

const writeRest = (
  kind: Kind,
  group: Exclude<Group, { op: "is" }>,
  wanted: Wanted,
) => {
  if ("values" in group) {
    return kind.has([...new Set(group.values)], wanted);
  }

  return kind.limits(group.op, group.value, wanted);
};

/** Writes one question about one field. Null is not in a list, and neither small nor large, and that is sure. */
export const writeGroup = (
  kind: Kind,
  group: Group,
  wanted: Wanted,
): Fragment => {
  if (group.op === "is") {
    return writeIs(kind, group.values, wanted);
  }

  if (wanted === "yes") {
    return writeRest(kind, group, wanted);
  }

  return joinAll("or", [kind.isNull, writeRest(kind, group, wanted)]);
};
