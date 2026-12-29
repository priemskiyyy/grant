import { readResource } from "src/rules/readResource";
import { refuse } from "src/rules/refuse";
import type { Plan } from "src/types/Plan";
import { isRecord } from "src/utils/isRecord";

/** Reads all rules. */
export const readResources = (resources: unknown): Plan[] => {
  if (!isRecord(resources)) {
    return refuse("`resources` has to be an object with your rules.");
  }

  return Object.entries(resources).map(([type, resource]) =>
    readResource(type, resource),
  );
};
