import fc from "fast-check";
import { Grant } from "src/Grant";
import { readByHand } from "src/laws/readByHand.fixture";
import { RUNS } from "src/laws/runs.fixture";
import { ACTIONS, NOW, people, rules, things } from "src/laws/thing.fixture";
import { question } from "src/rights/question";
import { describeDecision } from "src/rights/describeDecision";
import { expect, test } from "vitest";

const types = ["thing", "box"] satisfies ("thing" | "box")[];

test("every answer is the one that the definition gives, read by hand", () => {
  const heard = new Map<string, number>();

  fc.assert(
    fc.property(rules, people, things, (resources, person, row) => {
      const grant = new Grant({ resources, now: () => NOW });
      const rights = grant.with(person);

      for (const type of types) {
        for (const action of ACTIONS) {
          const ask = question(rights, `${type}.${action}`);
          const plain = describeDecision(ask(row));
          const withNote = describeDecision(ask(row, { fields: ["note"] }));

          const byHand = readByHand({
            rules: resources,
            ...person,
            now: NOW,
            type,
            action,
            row,
          });

          const isLocked = byHand === "yes, without the note";

          expect(plain).toBe(isLocked ? "yes" : byHand);
          expect(withNote).toBe(isLocked ? "field note" : byHand);
          heard.set(byHand, (heard.get(byHand) ?? 0) + 1);
        }
      }
    }),
    { numRuns: RUNS },
  );

  // A law about answers that never come says nothing.
  for (const answer of ["yes", "yes, without the note", "role", "row"]) {
    expect(heard.get(answer)).toBeGreaterThan(RUNS / 20);
  }

  expect(heard.get("never frozen")).toBeGreaterThan(RUNS / 100);
});
