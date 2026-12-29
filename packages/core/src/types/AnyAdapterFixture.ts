import type { Adapter } from "src/types/Adapter";
import type { AdapterFixture } from "src/types/AdapterFixture";

/** An adapter under test. Until it is read, nobody knows what it answers. */
export type AnyAdapterFixture = Omit<AdapterFixture, "adapter"> & {
  adapter: Pick<Adapter, "listen"> & {
    load: (ask: { who: string; signal: AbortSignal }) => Promise<unknown>;
  };
};
