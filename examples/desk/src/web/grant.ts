import { Grant } from "@priemskiyyy/grant";
import { createPreview, createRecorder } from "@priemskiyyy/grant-devtools";
import { http, wake } from "@priemskiyyy/grant-http";
import { simulcast } from "@priemskiyyy/grant-simulcast";
import { RealtimeClient } from "@priemskiyyy/simulcast";
import { sse } from "@priemskiyyy/simulcast-sse";
import { resources } from "src/resources";

export const realtime = new RealtimeClient({
  adapter: sse({ url: () => "/api/rights/events" }),
});

const server = http({
  url: "/api/rights",
  listen: [simulcast(realtime, { channel: (who) => `rights:${who}` }), wake()],
});

const preview = import.meta.env.DEV
  ? createPreview<typeof resources>(server)
  : null;

export const grant = new Grant({
  resources,
  adapter: preview?.adapter ?? server,
});

export const recorder = import.meta.env.DEV
  ? createRecorder({ grant, preview })
  : null;

declare module "@priemskiyyy/grant-react" {
  interface Register {
    grant: typeof grant;
  }
}
