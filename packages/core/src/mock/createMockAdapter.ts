import type { Loaded } from "src/types/Loaded";
import type { MockAdapter } from "src/types/MockAdapter";
import type { Resources } from "src/types/Resources";

/**
 * A server in your hands, for tests and previews: it answers what you tell it, fails when you want, and says that something changed.
 *
 * @example
 * ```ts
 * const server = createMockAdapter<typeof resources>();
 * const grant = new Grant({ resources, adapter: server.adapter });
 *
 * await grant.start({ who: "ada" });
 * server.change({ who: { id: "ada" }, held: [{ role: "admin", on: "everywhere" }] });
 * ```
 */
export const createMockAdapter = <
  Rules extends Resources = Resources,
>(): MockAdapter<Rules> => {
  const listeners = new Set<() => void>();
  const asked: string[] = [];

  let answer: { loaded: Loaded<Rules> } | { error: unknown } = {
    loaded: { who: null, held: [] },
  };

  let revision = 1;
  let waiting: (() => void)[] | null = null;

  return {
    asked,

    adapter: {
      load: async ({ who }) => {
        asked.push(who);

        await new Promise<void>((resolve) => {
          if (waiting === null) {
            resolve();
          } else {
            waiting.push(resolve);
          }
        });

        if ("error" in answer) {
          throw answer.error;
        }

        return { ...answer.loaded, revision };
      },

      listen: ({ changed }) => {
        const hear = () => changed();

        listeners.add(hear);

        return () => {
          listeners.delete(hear);
        };
      },
    },

    change: (loaded) => {
      answer = { loaded };
      revision += 1;

      for (const listener of [...listeners]) {
        listener();
      }
    },

    fail: (error = new Error("The server does not answer.")) => {
      answer = { error };
    },

    pause: () => {
      waiting = waiting ?? [];
    },

    resume: () => {
      const done = waiting ?? [];

      waiting = null;

      for (const resolve of done) {
        resolve();
      }
    },

    isListening: () => listeners.size > 0,
  };
};
