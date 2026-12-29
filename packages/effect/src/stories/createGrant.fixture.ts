import { Grant } from "@priemskiyyy/grant";
import type { Loaded } from "@priemskiyyy/grant";
import { resources } from "src/stories/desk.fixture";

/** A Grant whose database knows only the ones in `people`, and is down for everybody else. */
export const createGrant = () => {
  const people = new Map<string, Loaded<typeof resources>>();
  const signals: AbortSignal[] = [];

  const grant = new Grant({
    resources,
    adapter: {
      load: async ({ who, signal }) => {
        signals.push(signal);

        const loaded = people.get(who);

        if (loaded === undefined) {
          throw new Error("The database is down");
        }

        return { revision: 1, ...loaded };
      },
    },
  });

  return { grant, people, signals };
};
