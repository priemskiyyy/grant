import type { Listen } from "@priemskiyyy/grant";

/** Hears all of them, and stops all of them. When one cannot begin, the others do not stay behind, and when one cannot stop, the others still do. */
export const join =
  (signals: Listen[]): Listen =>
  (asked) => {
    const stops: (() => void)[] = [];

    /** Stops each of them once, and gives what went wrong. */
    const stopAll = () =>
      stops.splice(0).flatMap((stop): { error: unknown }[] => {
        try {
          stop();

          return [];
        } catch (error) {
          return [{ error }];
        }
      });

    try {
      for (const listen of signals) {
        stops.push(listen(asked));
      }
    } catch (error) {
      stopAll();

      throw error;
    }

    return () => {
      const [failure] = stopAll();

      if (failure !== undefined) {
        throw failure.error;
      }
    };
  };
