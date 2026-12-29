import type { Listen } from "@priemskiyyy/grant";

/**
 * Loads again when somebody comes back to the tab, and when the network is back. A laptop that slept heard nothing. For the web, and nothing happens elsewhere.
 *
 * @example
 * ```ts
 * http({ url: "/api/rights", listen: [wake()] });
 * ```
 */
export const wake =
  (): Listen =>
  ({ changed }) => {
    if (typeof document === "undefined") {
      return () => {};
    }

    const look = () => {
      if (document.visibilityState === "visible") {
        changed();
      }
    };

    document.addEventListener("visibilitychange", look);
    window.addEventListener("online", changed);

    return () => {
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("online", changed);
    };
  };
