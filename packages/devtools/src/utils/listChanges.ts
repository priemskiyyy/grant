import { isSame } from "@priemskiyyy/grant";
import type { Diagnostics, Kept } from "@priemskiyyy/grant";
import type { Change } from "src/types/Change";

const listMissing = (from: Kept[], held: Kept[]) =>
  from.filter((one) => !held.some((other) => isSame(one, other)));

/** While another try is on its way, nobody knows how it goes. */
const IS_OPEN: Record<
  Exclude<Diagnostics["status"]["status"], "failed">,
  boolean
> = { idle: false, loading: true, ready: false };

const readTrouble = ({ status }: Diagnostics, trouble: string | null) => {
  if (status.status === "failed") {
    return status.message;
  }

  if (IS_OPEN[status.status]) {
    return trouble;
  }

  return null;
};

/** What happened between two looks, the newest first. `trouble` is what the last try to load said, so that a server that is away for an hour is one line and not sixty. */
export const listChanges = (
  last: Diagnostics,
  next: Diagnostics,
  { trouble, at }: { trouble: string | null; at: number },
): { trouble: string | null; changes: Change[] } => {
  const isSomebodyElse = last.who !== next.who;
  const before = isSomebodyElse ? [] : last.held;
  const known = isSomebodyElse ? null : trouble;
  const now = readTrouble(next, known);
  const changes: Change[] = [];

  if (isSomebodyElse) {
    changes.push({ at, type: "person", who: next.who });
  }

  for (const held of listMissing(before, next.held)) {
    changes.push({ at, type: "taken", held });
  }

  for (const held of listMissing(next.held, before)) {
    changes.push({ at, type: "given", held });
  }

  if (now !== null && now !== known) {
    changes.push({ at, type: "failed", message: now });
  }

  if (now === null && known !== null) {
    changes.push({ at, type: "recovered" });
  }

  return { trouble: now, changes: changes.reverse() };
};
