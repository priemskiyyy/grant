import type { ActionOf } from "src/types/ActionOf";
import type { PeopleOption } from "src/types/PeopleOption";
import type { Resources } from "src/types/Resources";
import type { RowOf } from "src/types/RowOf";
import type { TestPerson } from "src/types/TestPerson";

/** What `attackFields` needs to know next to the Grant and the type. */
export type AttackFieldsOptions<
  Rules extends Resources,
  Type extends keyof Rules & string,
> = {
  action: ActionOf<Rules[Type]>;
  rows: RowOf<Rules[Type]>[];
  ask: (attempt: {
    person: TestPerson<Rules>;
    row: RowOf<Rules[Type]>;
  }) => object | null | Promise<object | null>;
} & PeopleOption<Rules>;
