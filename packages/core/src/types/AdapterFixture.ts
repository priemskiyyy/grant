import type { Adapter } from "src/types/Adapter";
import type { Held } from "src/types/Held";
import type { Resources } from "src/types/Resources";

/** An adapter with a server behind it, for `testAdapter`. */
export type AdapterFixture<Rules extends Resources = Resources> = {
  adapter: Adapter<Rules>;
  /** Who is asked for: somebody whom the server knows. */
  who: string;
  /** The id that comes back, when you ask by something else, such as an address. */
  id?: string;
  /** Say `false` when nobody in your app puts roles together, so that no such role is sent. */
  custom?: boolean;
  /** Gives this person other roles on the server, and says so in the way it does in reality. */
  change: (held: Held[]) => void | Promise<void>;
  /** From now on the server cannot be reached. */
  fail: () => void | Promise<void>;
  /** The connection was lost, and is back. Leave it out when there is none. */
  reconnect?: () => void | Promise<void>;
};
