import { question } from "src/rights/question";
import { refuse } from "src/rules/refuse";
import { getId } from "src/testing/internal/getId";
import type { AnyGrant } from "src/types/AnyGrant";
import type { TestPerson } from "src/types/TestPerson";

/** Whether the rules say yes to one person of a test. A server that says no to an object that nobody can judge is right, so a test with such an object would be green and prove nothing. */
export const ask = (
  grant: AnyGrant,
  { name: person, loaded }: TestPerson,
  asked: { name: string; row: object; fields?: string[] },
): boolean => {
  const { name, row, fields = [] } = asked;
  const found = question(grant.with(loaded), name);

  if (found === null) {
    return refuse(`there is no action "${name}".`);
  }

  const decision = found({ ...row }, { fields });

  if (decision.status === "unknown" && decision.because === "fields") {
    const gaps = decision.fields.map((field) => `"${field}"`).join(" and ");

    return refuse(
      `nobody can say whether "${person}" may "${name}" on ${getId(row)}: ${gaps} is not there, or it is of another type than the rules. Load the whole object into \`rows\`.`,
    );
  }

  return decision.status === "yes";
};
