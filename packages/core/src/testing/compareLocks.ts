import type { LockChange } from "src/types/LockChange";
import type { RightsLock } from "src/types/RightsLock";
import { unique } from "src/utils/unique";

type Change = LockChange["change"];

/** What a longer list means: one more way to be allowed. */
const compare = (before: string[], after: string[]): Change | null => {
  const isLonger = after.some((one) => !before.includes(one));
  const isShorter = before.some((one) => !after.includes(one));

  if (!isLonger && !isShorter) {
    return null;
  }

  if (before.includes("always")) {
    return "less";
  }

  if (after.includes("always") || !isShorter) {
    return "more";
  }

  if (!isLonger) {
    return "less";
  }

  return "other";
};

const NAME = String.raw`(?:[\w-]+|"(?:[^"\\]|\\.)*")`;
const CLOSING = new RegExp(String.raw`^${NAME}\.${NAME} (?:only|never) `);

const readChange = (
  fact: string,
  before: string[] | null,
  after: string[] | null,
): Change | null => {
  // A lock and a `never` close something, so it is open without them.
  if (CLOSING.test(fact) && before === null) {
    return "less";
  }

  if (CLOSING.test(fact) && after === null) {
    return "more";
  }

  return compare(before ?? [], after ?? []);
};

/**
 * What changed between two locks, and whether somebody may do more than before.
 *
 * @example
 * ```ts
 * compareLocks(before, createLock(resources));
 * // [{ change: "more", fact: "ticket.delete by agent", before: null, after: ["always"] }]
 * ```
 */
export const compareLocks = (
  before: RightsLock,
  after: RightsLock,
): LockChange[] =>
  unique([...Object.keys(before), ...Object.keys(after)])
    .sort()
    .flatMap((fact) => {
      const one = before[fact] ?? null;
      const other = after[fact] ?? null;
      const change = readChange(fact, one, other);

      if (change === null) {
        return [];
      }

      return [{ change, fact, before: one, after: other }];
    });
