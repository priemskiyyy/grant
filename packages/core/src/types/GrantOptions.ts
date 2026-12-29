import type { Adapter } from "src/types/Adapter";
import type { Resources } from "src/types/Resources";

export type GrantOptions<Rules extends Resources> = {
  /** Your rules, each made with `resource`. */
  resources: Rules;
  /** Where the roles come from. A server that has them in its hands needs none. */
  adapter?: Adapter<NoInfer<Rules>>;
  /**
   * Hears what goes wrong in your own code around Grant: in a listener, or when a line is closed. No answer changes because of it. Without this, it is an error that nobody caught, and that ends a Node process.
   *
   * Ask the rights nothing in here. A listener to `answers` that throws every time would throw for that question as well.
   *
   * A load that failed is not in here. `for` answers with it, and in an app it is in `status`.
   */
  onError?: (error: unknown) => unknown;
  /** The clock, for tests. */
  now?: () => number;
};
