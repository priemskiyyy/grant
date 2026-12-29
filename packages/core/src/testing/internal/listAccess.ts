import { refuse } from "src/rules/refuse";
import type { AnyGrant } from "src/types/AnyGrant";
import type { TestPerson } from "src/types/TestPerson";
import { isRecord } from "src/utils/isRecord";

const hasFields = (
  rights: unknown,
): rights is { fields: (row: object) => { [field: string]: string } } =>
  isRecord(rights) && typeof rights.fields === "function";

/** What one person of a test may do with each field, also with a locked one that the object of the test does not have. */
export const listAccess = (
  grant: AnyGrant,
  { loaded }: TestPerson,
  type: string,
  row: object,
): [field: string, access: string][] => {
  const rights: unknown = Reflect.get(grant.with(loaded), type);

  if (!hasFields(rights)) {
    return refuse(`there is no "${type}" in \`resources\`.`);
  }

  return Object.entries(rights.fields(row));
};
