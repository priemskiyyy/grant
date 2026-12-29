import type { Listen } from "@priemskiyyy/grant";
import { RealtimeClient } from "@priemskiyyy/simulcast";
import { websocket } from "@priemskiyyy/simulcast-websocket";
import { simulcast } from "src/simulcast";
import { expectTypeOf } from "vitest";

const realtime = new RealtimeClient({
  adapter: websocket({
    url: "wss://example.com",
    protocol: {
      subscribe: () => null,
      unsubscribe: () => null,
      decode: () => null,
    },
  }),
});

expectTypeOf(
  simulcast(realtime, {
    channel: (who) => `rights:${who}`,
    only: ({ data, native }) => {
      expectTypeOf(data).toEqualTypeOf<unknown>();
      expectTypeOf(native).toEqualTypeOf<MessageEvent>();

      return true;
    },
  }),
).toEqualTypeOf<Listen>();

// @ts-expect-error nobody knows where to listen
simulcast(realtime, {});

// @ts-expect-error the channel is one for each person, or everybody loads for everybody
simulcast(realtime, { channel: "rights" });
