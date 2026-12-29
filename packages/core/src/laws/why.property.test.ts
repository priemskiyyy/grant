import fc from "fast-check";
import { Grant } from "src/Grant";
import { RUNS } from "src/laws/runs.fixture";
import { spoilers } from "src/laws/spoilers.fixture";
import { ACTIONS, NOW, people, rules, things } from "src/laws/thing.fixture";
import { describeWhy } from "src/rights/describeWhy";
import { question } from "src/rights/question";
import type { Why } from "src/types/Why";
import { expect, test } from "vitest";

const isUnclear = ({ says }: { says: string }) => says === "unclear";

/** What the steps alone say. Whoever reads them has to come to the same answer. */
const conclude = ({ roles, nevers }: Why) => {
  const said = roles.map(({ says }) => says);
  const forbidden = nevers.find(({ says }) => says === "forbids");

  if (said.includes("yes") && forbidden !== undefined) {
    return `never ${forbidden.rule}`;
  }

  // What nobody can read is only a doubt when it decides.
  if ((said.includes("yes") ? nevers : roles).some(isUnclear)) {
    return "unknown";
  }

  return ["yes", "not this row", "role"].find((one) =>
    [...said, "role"].includes(one),
  );
};

const summarize = ({ decision }: Why) => {
  if (decision.status === "yes" || decision.status === "unknown") {
    return decision.status;
  }

  if (decision.because === "never") {
    return `never ${decision.rule}`;
  }

  if (decision.because === "row") {
    return "not this row";
  }

  return decision.because;
};

test("why() gives the same answer, and its steps lead to it", () => {
  fc.assert(
    fc.property(rules, people, things, (resources, person, row) => {
      const rights = new Grant({ resources, now: () => NOW }).with(person);

      for (const action of ACTIONS) {
        const ask = question(rights, `thing.${action}`);
        const why = ask.why(row);

        expect(why.decision).toEqual(ask(row));
        expect(conclude(why)).toBe(summarize(why));
        // Content stays where it is.
        expect(describeWhy(why).join()).not.toContain("secret");
      }
    }),
    { numRuns: RUNS / 2 },
  );
});

test("the same with something else in a field, which only matters when it decides", () => {
  const heard = { unknown: 0, sure: 0 };

  fc.assert(
    fc.property(
      rules,
      people,
      things,
      spoilers,
      (resources, person, row, spoil) => {
        const rights = new Grant({ resources, now: () => NOW }).with(person);
        const spoiled = spoil(row);

        // A field that is not there at all is a doubt for everybody, so that the first person finds the `select` that forgot it.
        fc.pre(Object.values(spoiled).every((value) => value !== undefined));

        for (const action of ACTIONS) {
          const why = question(rights, `thing.${action}`).why(spoiled);

          expect(conclude(why)).toBe(summarize(why));
          heard[why.decision.status === "unknown" ? "unknown" : "sure"] += 1;
        }
      },
    ),
    { numRuns: RUNS },
  );

  expect(heard.unknown).toBeGreaterThan(RUNS / 20);
  expect(heard.sure).toBeGreaterThan(RUNS);
});
