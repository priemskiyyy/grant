import { isSame } from "@priemskiyyy/grant";
import type { Shown } from "src/types/internal/Shown";

/** Selects once for the same rights. An answer that says the same as the last one is the last one, so React sees no change. */
export const createSelection = <Rights extends object>(
  select: (rights: Rights) => unknown,
  shown: { current: Shown },
) => {
  let last: { rights: Rights; selected: unknown } | null = null;

  return (rights: Rights) => {
    if (last !== null && last.rights === rights) {
      return last.selected;
    }

    const before = last ?? shown.current;
    const next = select(rights);

    const selected =
      before !== null && isSame(before.selected, next) ? before.selected : next;

    last = { rights, selected };

    return selected;
  };
};
