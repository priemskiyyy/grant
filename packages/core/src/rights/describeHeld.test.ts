import { describeHeld } from "src/rights/describeHeld";
import { expect, test } from "vitest";

test("one role, where it works and for how long", () => {
  expect([
    describeHeld({ role: "editor", on: { type: "folder", id: "f1" } }),
    describeHeld({ role: "editor", on: "everywhere", until: 0 }),
    describeHeld({ role: "editor", on: "everywhere", until: new Date(0) }),
    describeHeld({ role: "editor", on: "everywhere", until: Infinity }),
    describeHeld({ role: "editor", on: "everywhere", until: null }),
    describeHeld({
      role: { name: "Archive", can: ["folder.read", "folder.move"] },
      on: "everywhere",
    }),
  ]).toEqual([
    "editor on folder f1",
    "editor everywhere, until 1970-01-01T00:00:00.000Z",
    "editor everywhere, until 1970-01-01T00:00:00.000Z",
    "editor everywhere",
    "editor everywhere",
    "Archive (folder.read, folder.move) everywhere",
  ]);
});
