import type { ActionOf } from "src/types/ActionOf";
import type { Resources } from "src/types/Resources";
import type { RuleNameOf } from "src/types/RuleNameOf";
import type { Spelled } from "src/types/Spelled";

/** The names of all your rules under `never`. */
export type RuleNames<Rules extends Resources> = Spelled<
  {
    [Type in keyof Rules]: RuleNameOf<Rules[Type], ActionOf<Rules[Type]>>;
  }[keyof Rules]
>;
