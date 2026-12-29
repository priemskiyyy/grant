import type { createIsolate } from "src/living/createIsolate";
import type { ObservableValue } from "src/types/ObservableValue";

/** Keeps one state and hands out views of it. All of them change at the same moment, so nobody sees new rights with an old status. */
export const createStore = <State>(
  first: State,
  isolate: ReturnType<typeof createIsolate>,
) => {
  const listeners = new Set<() => void>();
  let state = first;

  const put = (next: State) => {
    state = next;
  };

  const tell = () => {
    for (const listener of [...listeners]) {
      // Whoever a listener before this one took away does not want to hear it.
      if (listeners.has(listener)) {
        isolate(listener);
      }
    }
  };

  return {
    get: () => state,
    /** Without a word. `tell` has to follow. */
    put,
    tell,

    set: (next: State) => {
      put(next);
      tell();
    },

    select: <Value>(read: (from: State) => Value): ObservableValue<Value> => ({
      get: () => read(state),
      subscribe: (listener) => {
        let last = read(state);

        const hear = () => {
          const next = read(state);

          if (!Object.is(next, last)) {
            last = next;
            listener();
          }
        };

        listeners.add(hear);

        return () => {
          listeners.delete(hear);
        };
      },
    }),
  };
};
