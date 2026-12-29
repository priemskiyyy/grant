import type { Give } from "src/types/Give";
import type { AnyGrant } from "src/types/AnyGrant";
import type { Held } from "src/types/Held";
import type { TestPerson } from "src/types/TestPerson";
import { isRecord } from "src/utils/isRecord";

type AskGive = (
  role: Held["role"],
  on: object,
  options: { until?: number },
) => Give;

const isAskGive = (value: unknown): value is AskGive =>
  typeof value === "function";

/** Whether the rules let one person of a test give this role on this object. */
export const askGive = (
  grant: AnyGrant,
  { loaded }: TestPerson,
  {
    type,
    role,
    row,
    until,
  }: { type: string; role: Held["role"]; row: object; until: number | null },
): boolean => {
  const rights: unknown = Reflect.get(grant.with(loaded), type);

  return (
    isRecord(rights) &&
    isAskGive(rights.give) &&
    rights.give(role, row, until === null ? {} : { until }).status === "yes"
  );
};
