import type { ActionOf } from "src/types/ActionOf";
import type { PeopleOption } from "src/types/PeopleOption";
import type { Resources } from "src/types/Resources";
import type { RowOf } from "src/types/RowOf";
import type { TestPerson } from "src/types/TestPerson";

/** What `attack` needs to know next to the Grant and the type. */
export type AttackOptions<
  Rules extends Resources,
  Type extends keyof Rules & string,
  Action extends ActionOf<Rules[Type]> = ActionOf<Rules[Type]>,
> = {
  rows: RowOf<Rules[Type]>[];
  /** All of them, when it is left out. */
  actions?: Action[];
  /** What an object may become. An action with a move needs a yes before and after it, also for the fields that it changes. */
  moves?: {
    [Name in NoInfer<Action>]?: Partial<RowOf<Rules[Type]>>[];
  };
  ask: (attempt: {
    person: TestPerson<Rules>;
    action: NoInfer<Action>;
    row: RowOf<Rules[Type]>;
    /** The object as it shall be, when somebody moves it. */
    next: RowOf<Rules[Type]> | null;
    /** What is different then, for a route that takes only that. */
    changes: Partial<RowOf<Rules[Type]>> | null;
  }) => boolean | Promise<boolean>;
} & PeopleOption<Rules>;
