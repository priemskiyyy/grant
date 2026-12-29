import type { ActionOf } from "src/types/ActionOf";
import type { Resources } from "src/types/Resources";
import type { RoleNameOf } from "src/types/RoleNameOf";

/** One resource with its actions, for a screen where somebody puts a role together. */
export type Listed<Rules extends Resources> = {
  [Type in keyof Rules & string]: {
    type: Type;
    can: ActionOf<Rules[Type]>[];
    roles: RoleNameOf<Rules[Type]>[];
  };
}[keyof Rules & string];
