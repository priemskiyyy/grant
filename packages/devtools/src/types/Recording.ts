import type { Diagnostics } from "@priemskiyyy/grant";
import type { Asked } from "src/types/Asked";
import type { Change } from "src/types/Change";
import type { HeldNow } from "src/types/HeldNow";
import type { Seen } from "src/types/Seen";

/** Everything that happened, for an inspector or a text. It has ids and no content. */
export type Recording = {
  who: string | null;
  revision: number | null;
  status: Diagnostics["status"];
  roles: HeldNow[];
  /** What the screen pretends, or `null` when it shows the truth. */
  seen: Seen[] | null;
  /** The newest first. */
  answers: Asked[];
  /** The newest first. */
  changes: Change[];
};
