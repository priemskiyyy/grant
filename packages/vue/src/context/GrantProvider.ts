import { follow } from "src/context/follow";
import { GRANT } from "src/context/GRANT";
import type { GrantProviderProps } from "src/types/GrantProviderProps";
import type { Moment } from "src/types/internal/Moment";
import { defineComponent, inject, provide, ssrContextKey, toRaw } from "vue";

/**
 * Hands one Grant to the components below. Who is there is said somewhere else, with `grant.start`.
 *
 * A provider inside another one shows its part of the screen as somebody else sees it.
 *
 * @example
 * ```vue
 * <GrantProvider :grant="grant">
 *   <App />
 * </GrantProvider>
 * ```
 */
export const GrantProvider = defineComponent(
  (props: GrantProviderProps, { slots }) => {
    // An app may keep it in a `ref`, and Vue makes something else of it there.
    const getGrant = () => toRaw(props.grant);

    // Fixed, because a part of the page that wakes up later was drawn with the same rights as the rest.
    const getFirst = (): Moment => {
      if (props.loaded === undefined) {
        return { rights: getGrant().blank(), status: { status: "idle" } };
      }

      return {
        rights: getGrant().with(props.loaded),
        status: { status: "ready" },
      };
    };

    const first = getFirst();

    // A server listens to nothing, because nobody would ever stop it. It also has one Grant for everybody.
    const isServer = inject(ssrContextKey, null) !== null;
    const getNow = isServer ? () => first : follow(getGrant);

    provide(GRANT, { getGrant, first, getNow });

    return () => slots.default?.();
  },
  { name: "GrantProvider", props: ["grant", "loaded"] },
);
