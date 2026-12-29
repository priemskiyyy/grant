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
import type { Thing, Things } from "src/laws/thing.fixture";
import { readPerson } from "src/living/readPerson";
import { give } from "src/rights/give";
import { question } from "src/rights/question";
import { reach } from "src/rights/reach";
import { readResources } from "src/rules/readResources";
import { holds } from "src/trees/holds";
import { isNothing } from "src/trees/isNothing";
import type { Held } from "src/types/Held";
import type { Kept } from "src/types/Kept";
import { expect, test } from "vitest";

const ANYONE: Kept = { role: "anyone", on: "everywhere" };
const ORDER = ["hidden", "read", "write"];

const types = ["thing", "box"] satisfies ("thing" | "box")[];

/**
 * `inside` believes the row: when a box says it is in team A, and a thing in it says team B, Grant follows each of them. So the law is about rows that agree with each other.
 *
 * A thing that names one box says nothing about the box around that one, so there is nothing to agree about. Only a list has all of them.
 */
const createAgreement = (resources: Things, box: Thing, held: Held[]) => {
  const plans = readResources(resources);
  const boxes = plans.find(({ type }) => type === "box");

  return (type: string, row: Thing) => {
    const plan = plans.find((one) => one.type === type);

    if (boxes === undefined || plan === undefined) {
      return false;
    }

    const hasList = plan.ways.get("box")?.some(({ op }) => op === "has");

    return held.every(({ on }) => {
      const here = reach(plan, on);

      const isAround =
        on !== "everywhere" && on.type === "box" && on.id !== box.id;

      if (isAround && hasList !== true) {
        return true;
      }

      return (
        !holds(reach(boxes, on), box) || isNothing(here) || holds(here, row)
      );
    });
  };
};

/** The boxes that a box says it is in. */
const listAround = (on: Thing | "everywhere") => {
  if (on === "everywhere") {
    return [];
  }

  return [...(on.team === null ? [] : [on.team]), ...on.parents];
};

/** A box, and what is in it. Left to luck, hardly anything is. */
const listNear = (on: Thing | "everywhere"): Thing[] => {
  if (on === "everywhere") {
    return [];
  }

  const inside: Thing = {
    ...on,
    id: "inside",
    team: on.id,
    parents: [on.id, ...listAround(on)],
  };

  return [on, inside];
};

test("law 4: whoever gives a role gives nothing that they do not have, now and until it ends", () => {
  const heard = new Map<string, number>();
  let compared = 0;

  fc.assert(
    fc.property(
      rules,
      people,
      helds,
      // Left to luck, hardly anybody has the role that they give.
      fc.option(
        fc.record({
          until: fc.constantFrom(NOW + 1, NOW + 2, null),
          isAround: fc.boolean(),
        }),
        { nil: undefined },
      ),
      fc.oneof(fc.constant<"everywhere">("everywhere"), things),
      fc.array(things, { minLength: 3, maxLength: 6 }),
      (resources, person, { role, until }, mine, on, rows) => {
        const { who } = person;
        const place = on === "everywhere" ? on : { type: "box", id: on.id };

        const around = { type: "box", id: listAround(on)[0] ?? "1" };

        const own: Held = {
          role,
          on: mine?.isAround === true ? around : place,
          until: mine?.until ?? null,
        };

        const { held } = readPerson({
          who,
          held: mine === undefined ? person.held : [...person.held, own],
        });

        const plans = readResources(resources);
        const [, plan] = plans;

        if (plan === undefined) {
          return;
        }

        const ask = (end: Held["until"]) =>
          give({
            plan,
            plans,
            person: { who, held: [...held, ANYONE] },
            now: NOW,
            role,
            on,
            until: end,
          });

        const answer = ask(until);
        const because = answer.status === "no" ? answer.because : answer.status;

        heard.set(because, (heard.get(because) ?? 0) + 1);

        if (answer.status === "no" && answer.because === "longer than yours") {
          expect(ask(answer.until)).toEqual({ status: "yes" });
          expect(ask(answer.until + 1)).toEqual(answer);
        }

        if (answer.status !== "yes") {
          return;
        }

        const given: Held = {
          role,
          on: place,
          ...(until !== undefined && { until }),
        };

        const agrees =
          on === "everywhere"
            ? () => true
            : createAgreement(resources, on, held);

        for (const moment of [NOW, NOW + 1, NOW + 1_000_000]) {
          const grant = new Grant({ resources, now: () => moment });
          const giver = grant.with({ who, held });
          // The same person, so that `me` means the same.
          const receiver = grant.with({ who, held: [given] });

          for (const type of types) {
            for (const row of [...rows, ...listNear(on)]) {
              if (!agrees(type, row)) {
                continue;
              }

              for (const action of ACTIONS) {
                const name = `${type}.${action}`;

                if (question(receiver, name)?.(row).status === "yes") {
                  expect(question(giver, name)?.(row)).toEqual({
                    status: "yes",
                  });
                  compared += 1;
                }
              }

              const mine = giver[type].fields(row);
              const theirs = receiver[type].fields(row);

              for (const field of ["note", "size"] satisfies (keyof Thing)[]) {
                expect(ORDER.indexOf(theirs[field])).toBeLessThanOrEqual(
                  ORDER.indexOf(mine[field]),
                );
              }
            }
          }
        }
      },
    ),
    { numRuns: RUNS },
  );

  expect(heard.get("yes")).toBeGreaterThan(RUNS / 10);
  expect(heard.get("more than yours")).toBeGreaterThan(RUNS / 10);
  expect(heard.get("longer than yours")).toBeGreaterThan(RUNS / 100);
  expect(compared).toBeGreaterThan(RUNS / 2);
});
