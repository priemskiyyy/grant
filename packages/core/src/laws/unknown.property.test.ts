import fc from "fast-check";
import { GrantError } from "src/errors/GrantError";
import { Grant } from "src/Grant";
import { RUNS } from "src/laws/runs.fixture";
import { spoilers } from "src/laws/spoilers.fixture";
import {
  ACTIONS,
  helds,
  NOW,
  people,
  rules,
  things,
} from "src/laws/thing.fixture";
import { question } from "src/rights/question";
import { expect, test } from "vitest";

test("law 6: while nothing is known, no answer is a yes or a no", () => {
  fc.assert(
    fc.property(rules, things, helds, (resources, row, { role }) => {
      const rights = new Grant({ resources }).blank();

      for (const action of ACTIONS) {
        const ask = question(rights, `thing.${action}`);

        expect(ask(row)).toEqual({ status: "unknown", because: "rights" });
        expect(ask.ever()).toEqual({ status: "unknown" });
        expect(() => ask.where()).toThrow(GrantError);
      }

      const custom = typeof role === "string" ? { name: role, can: [] } : role;

      expect(rights.thing.give({ ...custom, can: [] }, row)).toEqual({
        status: "unknown",
        because: "rights",
      });
    }),
    { numRuns: RUNS / 10 },
  );
});

test("an object with something missing, or with something else in a field, is never more allowed than the whole one", () => {
  const heard = { unknown: 0, yes: 0 };

  fc.assert(
    fc.property(
      rules,
      people,
      things,
      spoilers,
      (resources, person, row, spoil) => {
        const rights = new Grant({ resources, now: () => NOW }).with(person);
        const spoiled = spoil(row);

        for (const action of ACTIONS) {
          const ask = question(rights, `thing.${action}`);
          const whole = ask(row).status;
          const { status } = ask(spoiled);

          if (status !== "unknown") {
            heard.yes += status === "yes" ? 1 : 0;
            expect(status === "yes" && whole !== "yes").toBe(false);
          } else {
            heard.unknown += 1;
          }
        }
      },
    ),
    { numRuns: RUNS },
  );

  expect(heard.unknown).toBeGreaterThan(RUNS / 10);
  expect(heard.yes).toBeGreaterThan(RUNS / 20);
});
