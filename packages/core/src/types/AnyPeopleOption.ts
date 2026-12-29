import type { ActionNames } from "src/types/ActionNames";
import type { CustomRole } from "src/types/CustomRole";
import type { Resources } from "src/types/Resources";
import type { TestPerson } from "src/types/TestPerson";
import type { Who } from "src/types/Who";

/** Who comes to a server, for rules that nobody knows here. */
export type AnyPeopleOption = {
  who?: Who;
  custom?: CustomRole<ActionNames<Resources>>[];
  people?: TestPerson[] | undefined;
};
