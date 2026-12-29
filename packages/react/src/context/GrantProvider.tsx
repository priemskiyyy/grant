import { useMemo, useState } from "react";
import { GrantContext } from "src/context/GrantContext";
import type { GrantProviderProps } from "src/types/GrantProviderProps";
import type { Provided } from "src/types/internal/Provided";

/**
 * Hands one Grant to the tree below. Who is there is said somewhere else, with `grant.start`.
 *
 * A provider inside another one shows its part of the screen as somebody else sees it.
 *
 * @example
 * ```tsx
 * <GrantProvider grant={grant}>
 *   <App />
 * </GrantProvider>
 * ```
 */
export const GrantProvider = ({
  grant,
  loaded,
  children,
}: GrantProviderProps) => {
  // Fixed, because a part of the page that wakes up later was drawn with the same rights as the rest.
  const [first] = useState((): Provided["first"] => {
    if (loaded === undefined) {
      return { rights: grant.blank(), status: { status: "idle" } };
    }

    return { rights: grant.with(loaded), status: { status: "ready" } };
  });

  const provided = useMemo(() => ({ grant, first }), [grant, first]);

  return <GrantContext value={provided}>{children}</GrantContext>;
};
