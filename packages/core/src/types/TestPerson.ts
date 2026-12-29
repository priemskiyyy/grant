import type { Held } from "src/types/Held";
import type { HeldOf } from "src/types/HeldOf";
import type { Resources } from "src/types/Resources";
import type { WhoOf } from "src/types/WhoOf";

/** Somebody who comes to your server in a test, such as "editor of another team". Their roles have the names of your app, so they fit into its tables. */
export type TestPerson<Rules extends Resources = Resources> = {
  name: string;
  loaded: {
    who: WhoOf<Rules> | null;
    // For rules that nobody knows here, a role is any text.
    held: string extends keyof Rules
      ? (Omit<Held, "until"> & Pick<HeldOf<Rules>, "until">)[]
      : HeldOf<Rules>[];
  };
};
