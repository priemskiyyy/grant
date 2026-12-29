import { Grant } from "src/Grant";
import { question } from "src/rights/question";
import { resource } from "src/rules/resource";
import { acme, resources } from "src/stories/inbox.fixture";
import { expect, expectTypeOf, test } from "vitest";

const rights = new Grant({ resources }).with({
  who: { id: "bob", teams: [] },
  held: [{ role: "admin", on: "everywhere" }],
});

test("a question by its whole name is the same one", () => {
  const rename = question(rights, "workspace.rename");

  expect(rename).toBe(rights.workspace.rename);
  expectTypeOf(rename).toEqualTypeOf<typeof rights.workspace.rename>();
  expect(rename(acme)).toEqual({ status: "yes" });
});

test.each([
  "workspace.fly",
  "planet.read",
  "workspace",
  "",
  "workspace.pick",
  "workspace.constructor",
  "constructor.name",
  "__proto__.toString",
  "workspace.read.all",
])("there is no action %j", (name) => {
  expect(question(rights, name)).toBeNull();
});

test("something that has no rights has no questions", () => {
  expect(question({ workspace: null }, "workspace.read")).toBeNull();
  expect(question([], "0.read")).toBeNull();
  expect(
    question({ workspace: { read: () => {} } }, "workspace.read"),
  ).toBeNull();
});

test("a role on a folder works on what is shared with the folder, and on nothing else", () => {
  const doc = resource<{ id: string; guest: string }>()({
    can: ["read"],
    roles: { reader: ["read"] },
    inside: { folder: { shared: "guest" } },
  });

  const { read } = new Grant({ resources: { doc } }).with({
    who: { id: "ada" },
    held: [{ role: "reader", on: { type: "folder", id: "f1" } }],
  }).doc;

  expect(read({ id: "d1", guest: "f1" })).toEqual({ status: "yes" });
  expect(read({ id: "d2", guest: "f2" })).toMatchObject({ because: "role" });
});
