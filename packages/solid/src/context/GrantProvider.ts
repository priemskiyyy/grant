import { createComponent, untrack } from "solid-js";
import { isServer } from "solid-js/web";
import { follow } from "src/context/follow";
import { GrantContext } from "src/context/GrantContext";
import type { GrantProviderProps } from "src/types/GrantProviderProps";
import type { Moment } from "src/types/internal/Moment";

/**
 * Hands one Grant to the components below. Who is there is said somewhere else, with `grant.start`.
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
export const GrantProvider = (props: GrantProviderProps) => {
  const getGrant = () => props.grant;

  // Fixed, because a part of the page that wakes up later was drawn with the same rights as the rest.
  const first = untrack((): Moment => {
    if (props.loaded === undefined) {
      return { rights: props.grant.blank(), status: { status: "idle" } };
    }

    return {
      rights: props.grant.with(props.loaded),
      status: { status: "ready" },
    };
  });

  // A server listens to nothing, because nobody would ever stop it. It also has one Grant for everybody.
  const now = isServer ? () => first : follow(getGrant);

  return createComponent(GrantContext.Provider, {
    value: { getGrant, first, now },
    get children() {
      return props.children;
    },
  });
};
