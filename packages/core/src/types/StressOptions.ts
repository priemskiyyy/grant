import type { ActionOf } from "src/types/ActionOf";
import type { PeopleOption } from "src/types/PeopleOption";
import type { Resources } from "src/types/Resources";
import type { RowOf } from "src/types/RowOf";
import type { TestPerson } from "src/types/TestPerson";

/** What `stress` needs to know next to the Grant and the type. */
export type StressOptions<
  Rules extends Resources,
  Type extends keyof Rules & string,
  Action extends ActionOf<Rules[Type]> = ActionOf<Rules[Type]>,
> = {
  rows: RowOf<Rules[Type]>[];
  /** All of them, when it is left out. */
  actions?: Action[];
  become: (change: {
    who: string;
    person: TestPerson<Rules>;
  }) => void | Promise<void>;
  ask: (attempt: {
    who: string;
    action: NoInfer<Action>;
    row: RowOf<Rules[Type]>;
  }) => boolean | Promise<boolean>;
  /** How many histories. */
  runs?: number;
  /** How long each of them is. */
  steps?: number;
  /** The same seed gives the same histories. */
  seed?: number;
  /** The ids of the people whose roles change, `ada` and `bob` without it. Take two, because a server that mixes them up is the worst kind. */
  users?: string[];
} & PeopleOption<Rules>;
