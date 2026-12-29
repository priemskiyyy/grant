import { isSame } from "src/living/isSame";
import type { ObservableValue } from "src/types/ObservableValue";

/**
 * One answer out of everything, as a value of its own. Whoever listens hears only when that answer says something else, so of a list of 200 rows one is drawn again.
 *
 * The packages for React, Vue, Solid and Svelte do this for you. Use it for a framework that has none, or for a page without one.
 *
 * @example
 * ```ts
 * const decision = select(grant.rights, (rights) => rights.folder.delete(folder));
 *
 * const stop = decision.subscribe(() => {
 *   button.disabled = decision.get().status !== "yes";
 * });
 * ```
 */
export const select = <Value, Selected>(
  { get, subscribe }: ObservableValue<Value>,
  pick: (value: Value) => Selected,
): ObservableValue<Selected> => {
  let last: { selected: Selected } | null = null;

  const read = () => {
    const selected = pick(get());

    // Never the kept one without asking: `pick` may be about a row that is another one by now.
    if (last === null || !isSame(last.selected, selected)) {
      last = { selected };
    }

    return last.selected;
  };

  return {
    get: read,
    subscribe: (listener) => {
      let heard = read();

      return subscribe(() => {
        const selected = read();

        if (selected !== heard) {
          heard = selected;
          listener();
        }
      });
    },
  };
};
