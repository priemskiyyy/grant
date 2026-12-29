import type { HttpAdapter } from "src/types/HttpAdapter";
import type { HttpOptions } from "src/types/HttpOptions";
import { ask } from "src/utils/ask";
import { gather } from "src/utils/gather";
import { join } from "src/utils/join";
import { withLimit } from "src/utils/withLimit";

const LONGEST = 10_000;

/**
 * Loads the rights from your own server. It answers with what its own Grant loads: `{ revision, who, held }`.
 *
 * Your server takes the person from the session, and never from the address.
 *
 * @example
 * ```ts
 * const grant = new Grant({
 *   resources,
 *   adapter: http({ url: "/api/rights", listen: [wake(), every(60_000)] }),
 * });
 * ```
 */
export function http(options: HttpOptions): HttpAdapter;

export function http({
  url,
  headers = () => ({}),
  timeout = LONGEST,
  fetch = (...request) => globalThis.fetch(...request),
  listen = [],
}: HttpOptions): object {
  return {
    load: ({ who, signal }: { who: string; signal: AbortSignal }) =>
      withLimit(
        async (stop) =>
          ask({
            url: typeof url === "string" ? url : url(who),
            headers: await headers(),
            signal: stop,
            fetch,
          }),
        { signal, timeout },
      ),
    ...(listen.length > 0 && { listen: gather(join(listen)) }),
  };
}
