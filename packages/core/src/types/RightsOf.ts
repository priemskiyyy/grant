import type { ActionNames } from "src/types/ActionNames";
import type { ActionOf } from "src/types/ActionOf";
import type { Ask } from "src/types/Ask";
import type { CustomRole } from "src/types/CustomRole";
import type { Decision } from "src/types/Decision";
import type { FieldAccess } from "src/types/FieldAccess";
import type { FieldOf } from "src/types/FieldOf";
import type { Give } from "src/types/Give";
import type { LockedOf } from "src/types/LockedOf";
import type { Part } from "src/types/Part";
import type { Resource } from "src/types/Resource";
import type { Resources } from "src/types/Resources";
import type { RoleNameOf } from "src/types/RoleNameOf";
import type { RoleNamesOn } from "src/types/RoleNamesOn";
import type { RowOf } from "src/types/RowOf";
import type { Spelled } from "src/types/Spelled";
import type { RuleNameOf } from "src/types/RuleNameOf";

type Asks<One extends Resource, Row> = {
  [Action in ActionOf<One>]: Ask<
    Row,
    // There is no object yet, so a part of one is enough.
    Action extends "create" ? Part<Row> : Row,
    Decision<RuleNameOf<One, Action>, RoleNameOf<One>, FieldOf<Row>>
  >;
};

type Shown<Row, Locked extends keyof Row> = Omit<Row, Locked> &
  Partial<Pick<Row, Locked>>;

/** What this person may do with one kind of object. */
export type RightsOf<Rules extends Resources, Type extends keyof Rules> = Asks<
  Rules[Type],
  RowOf<Rules[Type]>
> & {
  /** The object without the fields that this person may not see. */
  pick: (
    row: RowOf<Rules[Type]>,
  ) => Shown<RowOf<Rules[Type]>, LockedOf<Rules[Type]>>;
  /** For a form: what this person sees and changes. It speaks of `only` alone. Whether the object may be changed at all is an action of yours. */
  fields: (row: RowOf<Rules[Type]>) => {
    [Field in keyof RowOf<Rules[Type]>]-?: FieldAccess;
  };
  /**
   * Would this person give more than they have? Whether they may invite at all is an action of yours, so ask both.
   *
   * @example
   * ```ts
   * every(rights.folder.share(folder), rights.folder.give("editor", folder));
   * ```
   */
  give: (
    role: Spelled<RoleNamesOn<Rules, Type>> | CustomRole<ActionNames<Rules>>,
    on: RowOf<Rules[Type]> | "everywhere",
    options?: { until?: number | Date | null },
  ) => Give<FieldOf<RowOf<Rules[Type]>>>;
};
