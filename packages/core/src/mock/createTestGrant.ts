import { Grant } from "src/Grant";
import { createMockAdapter } from "src/mock/createMockAdapter";
import type { Held } from "src/types/Held";
import type { Resources } from "src/types/Resources";
import type { TestGrant } from "src/types/TestGrant";
import type { Who } from "src/types/Who";
import type { WhoOption } from "src/types/WhoOption";

/**
 * A Grant with your rules and no server, for the tests of your screens.
 *
 * @example
 * ```ts
 * const { grant, become, fail, forget } = createTestGrant(resources);
 *
 * await become({ role: "editor", on: { type: "folder", id: folder.id } });
 * ```
 */
export function createTestGrant<const Rules extends Resources>(
  resources: Rules,
  ...options: { id: string } extends WhoOption<Rules>["who"]
    ? [options?: WhoOption<Rules> & { now?: () => number }]
    : [options: WhoOption<Rules> & { now?: () => number }]
): TestGrant<Rules>;

export function createTestGrant(
  resources: Resources,
  { who = { id: "somebody" }, now }: { who?: Who; now?: () => number } = {},
): object {
  const server = createMockAdapter();

  const grant = new Grant({
    resources,
    adapter: server.adapter,
    ...(now !== undefined && { now }),
  });

  /** Another load may be on its way, so this waits for one of its own. */
  const follow = () => grant.start({ who: who.id });

  return {
    grant,
    become: (...held: Held[]) => {
      server.change({ who, held });

      return follow();
    },
    fail: () => {
      server.fail();

      return follow();
    },
    forget: () => grant.dispose(),
  };
}
