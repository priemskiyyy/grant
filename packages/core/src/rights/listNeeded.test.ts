import { listNeeded } from "src/rights/listNeeded";
import { readResources } from "src/rules/readResources";
import { expect, test } from "vitest";

test("every field that an answer looks at, once", () => {
  const [plan] = readResources({
    ticket: {
      can: ["read", "close"],
      roles: {
        a: { read: [{ owner: { my: "id" } }, { team: "x" }] },
        b: "everything",
      },
      never: { close: { locked: { isLocked: true } } },
      inside: { team: ["team", { has: "teams" }] },
    },
  });

  if (plan === undefined) {
    throw new Error("There is one resource.");
  }

  expect(listNeeded(plan, "read")).toEqual(["owner", "team", "teams", "id"]);
  expect(listNeeded(plan, "close")).toEqual([
    "isLocked",
    "team",
    "teams",
    "id",
  ]);
});
