import type { ActionNames } from "src/types/ActionNames";
import type { CustomRole } from "src/types/CustomRole";
import type { Resources } from "src/types/Resources";
import type { TestPerson } from "src/types/TestPerson";
import type { WhoOption } from "src/types/WhoOption";

/** Who comes to your server: everybody from `createPeople`, or the ones that you give. */
export type PeopleOption<Rules extends Resources> =
  // TypeScript explains the last one, and `who` is what people forget.
  | { people: TestPerson<Rules>[]; who?: never; custom?: never }
  | (WhoOption<Rules> & {
      /** Roles that somebody put together in your app. */
      custom?: CustomRole<ActionNames<Rules>>[];
      people?: never;
    });
