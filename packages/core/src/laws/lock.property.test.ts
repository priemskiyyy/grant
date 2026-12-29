import fc from "fast-check";
import { Grant } from "src/Grant";
import { RUNS } from "src/laws/runs.fixture";
import { ACTIONS, NOW, people, rules, things } from "src/laws/thing.fixture";
import type { Things } from "src/laws/thing.fixture";
import { question } from "src/rights/question";
import { compareLocks } from "src/testing/compareLocks";
import { createLock } from "src/testing/createLock";
import type { LockChange } from "src/types/LockChange";
import { expect, test } from "vitest";

const hows = fc.constantFrom<("same" | "none" | "both" | "theirs")[]>(
  "same",
  "same",
  "none",
  "both",
  "theirs",
);

const edit = <Part extends object>(
  how: "same" | "none" | "both" | "theirs",
  mine: Part,
  theirs: Part,
  nothing: Part,
): Part => {
  const parts = {
    same: mine,
    none: nothing,
    both: { ...theirs, ...mine },
    theirs,
  };

  return parts[how];
};

const NOBODY: Things["thing"]["roles"] = { admin: [], member: [], guest: [] };
const NOTE: { fields?: "note"[] }[] = [{}, { fields: ["note"] }];

/** The same rules with some parts of others, because two random ones have nothing in common. */
const pairs = fc
  .record({
    one: rules,
    other: rules,
    roles: hows,
    never: hows,
    inside: hows,
    only: hows,
  })
  .map(({ one, other, ...how }): [Things, Things] => {
    const [mine, theirs] = [one.thing, other.thing];

    const thing = {
      can: mine.can,
      roles: edit(how.roles, mine.roles, theirs.roles, NOBODY),
      never: edit(how.never, mine.never ?? {}, theirs.never ?? {}, {}),
      inside: edit(how.inside, mine.inside ?? {}, theirs.inside ?? {}, {}),
      only: edit(how.only, mine.only ?? {}, theirs.only ?? {}, {}),
    };

    return [one, { ...one, thing }];
  });

const summarize = (changes: LockChange[]) => {
  const has = (wanted: LockChange["change"]) =>
    changes.some(({ change }) => change === wanted);

  if (has("other") || (has("more") && has("less"))) {
    return "other";
  }

  if (has("more")) {
    return "more";
  }

  if (has("less")) {
    return "less";
  }

  return "nothing";
};

test("when a lock says that nobody may do more, nobody may, and when it says nothing changed, nothing did", () => {
  const heard = { nothing: 0, less: 0, more: 0, other: 0 };

  fc.assert(
    fc.property(
      pairs,
      fc.boolean(),
      people,
      fc.array(things, { minLength: 3, maxLength: 5 }),
      ([one, other], isBackwards, person, rows) => {
        const [before, after] = isBackwards ? [other, one] : [one, other];

        const summary = summarize(
          compareLocks(createLock(before), createLock(after)),
        );

        heard[summary] += 1;

        if (summary === "other") {
          return;
        }

        const old = new Grant({ resources: before, now: () => NOW });
        const next = new Grant({ resources: after, now: () => NOW });

        for (const action of ACTIONS) {
          for (const row of rows) {
            for (const options of NOTE) {
              const ask = (grant: typeof old) =>
                question(grant.with(person), `thing.${action}`)(row, options)
                  .status;

              const was = ask(old);
              const is = ask(next);

              if (summary !== "more") {
                expect(is === "yes" && was !== "yes").toBe(false);
              }

              if (summary !== "less") {
                expect(was === "yes" && is !== "yes").toBe(false);
              }
            }
          }
        }
      },
    ),
    { numRuns: RUNS },
  );

  expect(Math.min(...Object.values(heard))).toBeGreaterThan(RUNS / 50);
});
