import type { Rights } from "@priemskiyyy/grant";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useProvided } from "src/hooks/internal/useProvided";
import type { RegisteredRules } from "src/types/RegisteredRules";
import type { Shown } from "src/types/internal/Shown";
import { createSelection } from "src/utils/createSelection";

const everything = (rights: Rights<RegisteredRules>): unknown => rights;

/**
 * What the person in front of the screen may do. The component draws itself again when an answer changes.
 *
 * With `select`, only when that answer changes. Answers are compared by what they say, so a row of a long list keeps still while the others change.
 *
 * @example
 * ```tsx
 * const { folder } = useRights();
 * const decision = useRights((rights) => rights.folder.delete(row));
 *
 * <button disabled={decision.status !== "yes"}>Delete</button>;
 * ```
 */
export function useRights(): Rights<RegisteredRules>;

export function useRights<Selected>(
  select: (rights: Rights<RegisteredRules>) => Selected,
): Selected;

export function useRights(
  select: (rights: Rights<RegisteredRules>) => unknown = everything,
): unknown {
  const { grant, first } = useProvided("useRights()");

  // A `select` that is written in the component is a new one every time, and must not forget what is on the screen.
  const shown = useRef<Shown>(null);
  const pick = useMemo(() => createSelection(select, shown), [select]);

  const selected = useSyncExternalStore(
    grant.rights.subscribe,
    () => pick(grant.rights.get()),
    () => pick(first.rights),
  );

  useEffect(() => {
    shown.current = { selected };
  }, [selected]);

  return selected;
}
