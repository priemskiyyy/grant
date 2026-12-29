import type { Held, Resources } from "@priemskiyyy/grant";
import type { Adapter } from "@priemskiyyy/grant";
import type { Preview } from "src/types/Preview";
import { createListeners } from "src/utils/createListeners";

/**
 * Shows the screen as somebody with other roles sees it. It stands in front of your adapter, and changes nothing until you say so.
 *
 * **It changes the screen only.** Your server hears nothing of it, and goes on answering for the person who signed in. Leave it out of a release.
 *
 * @example
 * ```ts
 * const preview = createPreview<typeof resources>(http({ url: "/api/rights" }));
 * const grant = new Grant({ resources, adapter: preview.adapter });
 *
 * preview.see({ role: "viewer", on: "everywhere" });
 * preview.stop();
 * ```
 */
export const createPreview = <Rules extends Resources = Resources>(
  adapter: Adapter<Rules>,
): Preview<Rules> => {
  const listeners = createListeners();

  let seen: Held[] | null = null;
  let switches = 0;

  const show = (next: Held[] | null) => {
    seen = next;
    switches += 1;
    listeners.tell();
  };

  return {
    adapter: {
      load: async (ask) => {
        // As it is now. When somebody switches in the meantime, another load is on its way.
        const held = seen;
        const newer = switches;
        const answer = await adapter.load(ask);

        if (newer === 0) {
          return answer;
        }

        return {
          ...answer,
          held: held ?? answer.held,
          // Grant takes only what is newer, and the server did not change.
          revision: answer.revision + newer,
        };
      },

      listen: ({ who, changed }) => {
        const stop = adapter.listen?.({ who, changed });
        const leave = listeners.add(changed);

        return () => {
          leave();
          stop?.();
        };
      },
    },

    see: (...held) => show(held),

    stop: () => {
      if (seen !== null) {
        show(null);
      }
    },

    seen: {
      get: () => seen,
      subscribe: listeners.add,
    },
  };
};
