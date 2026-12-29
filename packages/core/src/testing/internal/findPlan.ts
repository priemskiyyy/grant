import { readResources } from "src/rules/readResources";
import { refuse } from "src/rules/refuse";
import type { Plan } from "src/types/Plan";
import type { Resources } from "src/types/Resources";

/** The rules of one resource, or a mistake that names the ones that there are. */
export const findPlan = (resources: Resources, type: string): Plan => {
  const plans = readResources(resources);
  const plan = plans.find((one) => one.type === type);

  if (plan === undefined) {
    return refuse(
      `there is no "${type}" in \`resources\`, only ${plans.map((one) => `"${one.type}"`).join(", ")}.`,
    );
  }

  return plan;
};
