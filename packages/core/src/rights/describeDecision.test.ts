import { describeDecision } from "src/rights/describeDecision";
import type { Decision } from "src/types/Decision";
import { expect, test } from "vitest";

test.each<[string, Decision]>([
  ["yes", { status: "yes" }],
  ["unknown rights", { status: "unknown", because: "rights" }],
  [
    "unknown fields team, owner",
    { status: "unknown", because: "fields", fields: ["team", "owner"] },
  ],
  ["role", { status: "no", because: "role", needs: ["editor"] }],
  ["row", { status: "no", because: "row" }],
  ["never closed", { status: "no", because: "never", rule: "closed" }],
  ["field note", { status: "no", because: "field", fields: ["note"] }],
])("%s", (text, decision) => {
  expect(describeDecision(decision)).toBe(text);
});
