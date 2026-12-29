import type { Grant } from "src/Grant";
import type { HeldOf } from "src/types/HeldOf";
import type { Resources } from "src/types/Resources";

/** A screen in every state. */
export type TestGrant<Rules extends Resources> = {
  grant: Grant<Rules>;
  /** This person has these roles from now on, and no others. The screen follows at once. */
  become: (...held: HeldOf<Rules>[]) => Promise<void>;
  /** The server does not answer any more. What was known stays known. */
  fail: () => Promise<void>;
  /** Nobody knows anything yet, as in the first second of an app. */
  forget: () => void;
};
