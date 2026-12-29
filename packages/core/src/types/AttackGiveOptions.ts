import type { ActionOf } from "src/types/ActionOf";
import type { PeopleOption } from "src/types/PeopleOption";
import type { Resources } from "src/types/Resources";
import type { RowOf } from "src/types/RowOf";
import type { TestPerson } from "src/types/TestPerson";

/** What `attackGive` needs to know next to the Grant and the type. */
export type AttackGiveOptions<
  Rules extends Resources,
  Type extends keyof Rules & string,
> = {
  /** What somebody has to be allowed to do before they give any role, such as `invite`. */
  action: ActionOf<Rules[Type]>;
  rows: RowOf<Rules[Type]>[];
  /** The roles that your route takes. All of them, when it is left out, and the ones in `custom`. */
  roles?: TestPerson<Rules>["loaded"]["held"][number]["role"][];
  /** Moments when the new role ends, for a route that takes one. `null` is never, and the only one when this is left out. */
  untils?: (number | null)[];
  /** Whether the role was given. The person who gets it may have it already, so take it away first. */
  ask: (attempt: {
    person: TestPerson<Rules>;
    role: TestPerson<Rules>["loaded"]["held"][number]["role"];
    row: RowOf<Rules[Type]>;
    until: number | null;
  }) => boolean | Promise<boolean>;
} & PeopleOption<Rules>;
