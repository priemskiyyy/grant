import { isSame } from "@priemskiyyy/grant";
import type { Rights } from "@priemskiyyy/grant";
import type { Current } from "../types/Current.js";
import type { RegisteredRules } from "../types/RegisteredRules.js";
import { useObservable } from "./internal/useObservable.svelte.js";
import { useProvided } from "./internal/useProvided.js";

const everything = (rights: Rights<RegisteredRules>): unknown => rights;

/**
 * What the person in front of the screen may do. Read it with `.current`.
 *
 * With `select` it is one answer, and the same object while it says the same. It may use props and state, and follows them.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const { folder }: { folder: Folder } = $props();
 *   const decision = useRights((rights) => rights.folder.delete(folder));
 * </script>
 *
 * <button disabled={decision.current.status !== "yes"}>Delete</button>
 * ```
 */
export function useRights(): Current<Rights<RegisteredRules>>;

export function useRights<Selected>(
  select: (rights: Rights<RegisteredRules>) => Selected,
): Current<Selected>;

export function useRights(
  select: (rights: Rights<RegisteredRules>) => unknown = everything,
): Current<unknown> {
  const { getGrant, isAwake, first } = useProvided("useRights()");

  const rights = useObservable(() => getGrant().rights, {
    isAwake,
    first: first.rights,
  });

  let last: unknown;

  return {
    // Asked every time, because a click that nobody draws for has to hear the newest answer, too.
    get current() {
      const selected = select(rights.current);

      if (!isSame(last, selected)) {
        last = selected;
      }

      return last;
    },
  };
}
