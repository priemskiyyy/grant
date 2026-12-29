import type { Resources } from "src/types/Resources";
import type { RoleNameOf } from "src/types/RoleNameOf";

/** The roles of your app. */
export type RoleNames<Rules extends Resources> = {
  [Type in keyof Rules]: RoleNameOf<Rules[Type]>;
}[keyof Rules];
