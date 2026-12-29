import type { Listen } from "@priemskiyyy/grant";

const PAUSE = 100;

/** Many things that happen together load once at the beginning, and once more at the end. A request for each of them would tell nothing new. */
export const gather =
  (listen: Listen): Listen =>
  ({ who, changed }) => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let isMissed = false;

    const hear = () => {
      if (timer !== null) {
        isMissed = true;

        return;
      }

      isMissed = false;
      timer = setTimeout(() => {
        timer = null;

        if (isMissed) {
          hear();
        }
      }, PAUSE);
      changed();
    };

    const stop = listen({ who, changed: hear });

    return () => {
      try {
        stop();
      } finally {
        // Last, because a signal may speak while it is stopped, or fail.
        clearTimeout(timer ?? undefined);
      }
    };
  };
