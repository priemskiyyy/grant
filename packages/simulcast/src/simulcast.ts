import type { Listen } from "@priemskiyyy/grant";
import type { RealtimeChannel } from "@priemskiyyy/simulcast";
import type { SimulcastOptions } from "src/types/SimulcastOptions";

/**
 * Hears from your server that the rights of somebody changed. The message says that and nothing else: Grant loads what they are now.
 *
 * What was said while the connection was gone is not known, so Grant also loads when it is back.
 *
 * @example
 * ```ts
 * const grant = new Grant({
 *   resources,
 *   adapter: http({
 *     url: "/api/rights",
 *     listen: [simulcast(realtime, { channel: (who) => `rights:${who}` })],
 *   }),
 * });
 * ```
 */
export const simulcast =
  <Native>(
    realtime: { channel: (name: string) => RealtimeChannel<Native> },
    { channel, only = () => true }: SimulcastOptions<Native>,
  ): Listen =>
  ({ who, changed }) => {
    const { subscribe, status } = realtime.channel(channel(who));

    const stopStatus = status.subscribe(() => {
      const { state, recovered } = status.get();

      if (state === "subscribed" && !recovered) {
        changed();
      }
    });

    const stopMessages = subscribe((publication) => {
      if (only(publication)) {
        changed();
      }
    });

    return () => {
      stopStatus();
      stopMessages();
    };
  };
