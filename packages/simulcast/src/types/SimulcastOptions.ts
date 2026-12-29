import type { RealtimePublication } from "@priemskiyyy/simulcast";

export type SimulcastOptions<Native = unknown> = {
  /** Where your server says that the rights of this person changed. */
  channel: (who: string) => string;
  /** For a channel that says other things as well. Without it, every message means that something changed. */
  only?: (publication: RealtimePublication<Native>) => boolean;
};
