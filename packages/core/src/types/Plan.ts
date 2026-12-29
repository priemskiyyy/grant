import type { Conditions } from "src/types/Conditions";
import type { WayPlan } from "src/types/WayPlan";
import type { RolePlan } from "src/types/RolePlan";

/** One resource, read and checked. Maps, because an object also has a `constructor`, and nobody should be one. */
export type Plan = {
  type: string;
  can: string[];
  roles: Map<string, RolePlan>;
  nevers: Map<string, Map<string, Conditions>>;
  ways: Map<string, WayPlan[]>;
  locks: Map<string, { read: string[] | null; write: string[] | null }>;
};
