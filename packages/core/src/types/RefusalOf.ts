import type { FieldOf } from "src/types/FieldOf";
import type { FoundBy } from "src/types/FoundBy";
import type { Refusal } from "src/types/Refusal";
import type { Resources } from "src/types/Resources";
import type { RuleNameOf } from "src/types/RuleNameOf";

/** What a server says to somebody who may not do this one thing. `Changed` is what they want to change, if anything. */
export type RefusalOf<
  Rules extends Resources,
  Name extends string,
  Changed = never,
> = Name extends `${infer Type}.${infer Action}`
  ? Refusal<
      RuleNameOf<Rules[Type], Action>,
      [Changed] extends [never] ? never : FieldOf<FoundBy<Rules, Name>>
    >
  : never;
