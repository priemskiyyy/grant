import fc from "fast-check";
import { Grant } from "src/Grant";
import { RUNS } from "src/laws/runs.fixture";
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

const NOTE = ["note"] satisfies "note"[];

test("law 2: nothing given, nothing allowed, but for what anyone may", () => {
  fc.assert(
    fc.property(rules, people, things, (resources, { who }, row) => {
      const { anyone, ...roles } = { anyone: [], ...resources.thing.roles };
      const thing = { ...resources.thing, roles };

      const grant = new Grant({
        resources: { ...resources, thing },
        now: () => NOW,
      });

      const rights = grant.with({ who, held: [] });

      for (const action of ACTIONS) {
        const ask = question(rights, `thing.${action}`);

        expect(ask(row)).toMatchObject({ status: "no", because: "role" });
        expect(ask.ever()).toEqual({ status: "no" });
      }

      // Without this line the test would not notice when `anyone` is no longer taken away.
      expect(anyone).toBeDefined();
    }),
    { numRuns: RUNS },
  );
});

test("law 3: one more role never takes a right away, and pick never shows less", () => {
  let kept = 0;

  fc.assert(
    fc.property(
      rules,
      people,
      helds,
      things,
      (resources, { who, held }, another, row) => {
        const grant = new Grant({ resources, now: () => NOW });
        const less = grant.with({ who, held });
        const more = grant.with({ who, held: [...held, another] });

        for (const action of ACTIONS) {
          for (const fields of [[], NOTE]) {
            const before = question(less, `thing.${action}`)(row, { fields });
            const after = question(more, `thing.${action}`)(row, { fields });

            if (before.status === "yes") {
              expect(after).toEqual({ status: "yes" });
              kept += 1;
            }
          }
        }

        expect(more.thing.pick(row)).toMatchObject(less.thing.pick(row));
      },
    ),
    { numRuns: RUNS },
  );

  expect(kept).toBeGreaterThan(RUNS / 10);
});
