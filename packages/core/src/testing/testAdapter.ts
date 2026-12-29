import { readAnswer } from "src/living/readAnswer";
import { adapterPromises } from "src/testing/internal/adapterPromises";
import type { AdapterFixture } from "src/types/AdapterFixture";
import type { AnyAdapterFixture } from "src/types/AnyAdapterFixture";
import type { Resources } from "src/types/Resources";

const PAUSE = 5;

/** Asks again and again, until it is so or the time is over. */
const waitUntil = async (isSo: () => boolean, patience: number) => {
  for (let waited = 0; waited < patience && !isSo(); waited += PAUSE) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, PAUSE);
    });
  }

  return isSo();
};

/**
 * Tests that an adapter of your own keeps its promises: it says what the server knows, an outage is no empty list of roles, and it stops when it shall. Returns the promises that it breaks.
 *
 * `create` makes a new one with a server behind it, for each promise.
 *
 * @example
 * ```ts
 * const problems = await testAdapter(() => {
 *   const server = createFakeServer();
 *
 *   return {
 *     adapter: mine(server),
 *     who: "ada",
 *     change: (held) => server.setRoles("ada", held),
 *     fail: () => server.stop(),
 *     reconnect: () => server.dropConnections(),
 *   };
 * });
 *
 * expect(problems).toEqual([]);
 * ```
 */
export function testAdapter<Rules extends Resources>(
  create: () => AdapterFixture<Rules> | Promise<AdapterFixture<Rules>>,
  /** `patience` is how long it waits for something to happen, in milliseconds. */
  options?: { patience?: number },
): Promise<string[]>;

export async function testAdapter(
  create: () => AnyAdapterFixture | Promise<AnyAdapterFixture>,
  { patience = 200 }: { patience?: number } = {},
): Promise<string[]> {
  const problems: string[] = [];

  for (const [problem, keeps] of Object.entries(adapterPromises)) {
    const fixture = await create();
    const { adapter, who } = fixture;

    const isKept = await keeps(fixture, {
      until: (isSo) => waitUntil(isSo, patience),
      load: async () =>
        readAnswer(
          await adapter.load({ who, signal: new AbortController().signal }),
        ),
    });

    if (!isKept) {
      problems.push(problem);
    }
  }

  return problems;
}
