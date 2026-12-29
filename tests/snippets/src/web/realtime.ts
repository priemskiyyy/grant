import { RealtimeClient } from "@priemskiyyy/simulcast";
import { createMockAdapter } from "@priemskiyyy/simulcast/mock";

const { adapter } = createMockAdapter();

/** The client that an app with Simulcast has already. */
export const realtime = new RealtimeClient({ adapter });
