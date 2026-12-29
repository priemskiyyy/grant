import { refuse } from "src/rules/refuse";
import type { WayPlan } from "src/types/WayPlan";
import { isRecord } from "src/utils/isRecord";
import { isString } from "src/utils/isString";

/** What is in there is one word, because of two of them nobody knows which one was meant. */
const readWord = (way: unknown, word: "has" | "shared"): unknown => {
  if (isRecord(way) && Object.keys(way).length === 1) {
    return way[word];
  }

  return undefined;
};

/** Reads how a parent is found: a field, a field with a list, one that it is only shared with, or several ways. */
export const readWays = (ways: unknown, at: string): WayPlan[] => {
  const given: unknown[] = Array.isArray(ways) ? ways : [ways];

  return given.map((way) => {
    const shared = readWord(way, "shared");
    const isShared = shared !== undefined;
    const straight = isShared ? shared : way;

    if (isString(straight)) {
      return { field: straight, op: "is", isShared };
    }

    const list = readWord(straight, "has");

    if (isString(list)) {
      return { field: list, op: "has", isShared };
    }

    return refuse(
      `${at} has to be the name of a field, or { has: "..." } for a field with a list. Around either of them, { shared: ... } is for who else has it.`,
    );
  });
};
