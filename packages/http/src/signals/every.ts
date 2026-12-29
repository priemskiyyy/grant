import type { Listen } from "@priemskiyyy/grant";

/**
 * Loads again after so many milliseconds, for a server that cannot say that something changed. This is how long somebody sees a button after losing a role.
 *
 * @example
 * ```ts
 * http({ url: "/api/rights", listen: [every(60_000)] });
 * ```
 */
export const every =
  (pause: number): Listen =>
  ({ changed }) => {
    const timer = setInterval(changed, pause);

    return () => clearInterval(timer);
  };
