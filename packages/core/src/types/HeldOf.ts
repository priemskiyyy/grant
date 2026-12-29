import type { ActionNames } from "src/types/ActionNames";
import type { CustomRole } from "src/types/CustomRole";
import type { PlaceTypes } from "src/types/PlaceTypes";
import type { Resources } from "src/types/Resources";
import type { RoleNames } from "src/types/RoleNames";
import type { Spelled } from "src/types/Spelled";

/**
 * One role that somebody has, with the names of your app. Use it where you write one down, so that a typing mistake does not reach the database. There, `until` is a moment in milliseconds.
 *
 * @example
 * ```ts
 * const held: HeldOf<typeof resources> = {
 *   role: "editor",
 *   on: { type: "folder", id: folder.id },
 * };
 * ```
 */
export type HeldOf<Rules extends Resources> = {
  role: Spelled<RoleNames<Rules>> | CustomRole<ActionNames<Rules>>;
  on: { type: Spelled<PlaceTypes<Rules>>; id: string } | "everywhere";
  until?: number | null;
};
