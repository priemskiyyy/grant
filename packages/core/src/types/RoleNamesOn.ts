import type { ParentOf } from "src/types/ParentOf";
import type { Resources } from "src/types/Resources";
import type { RoleNameOf } from "src/types/RoleNameOf";

/** The roles that do something on one kind of place: its own, and those of everything that can be inside it. */
export type RoleNamesOn<Rules extends Resources, Type extends keyof Rules> = {
  [Other in keyof Rules]: Type extends Other | ParentOf<Rules[Other]>
    ? RoleNameOf<Rules[Other]>
    : never;
}[keyof Rules];
