import type {
  Adapter,
  HeldOf,
  ObservableValue,
  Resources,
} from "@priemskiyyy/grant";
import type { Seen } from "src/types/Seen";

/** An adapter that can say something else about the roles, for as long as you want. */
export type Preview<Rules extends Resources = Resources> = {
  /** For `new Grant({ adapter })`, in the place of the real one. */
  adapter: Adapter<Rules>;
  /** The screen shows what this person would see with these roles, and no others. Without any, it shows what somebody without roles sees. */
  see: (...held: HeldOf<Rules>[]) => void;
  /** The real roles again. */
  stop: () => void;
  /** What the screen pretends right now, or `null`. */
  seen: ObservableValue<Seen[] | null>;
};
