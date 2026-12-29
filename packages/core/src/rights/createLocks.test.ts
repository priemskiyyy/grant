import { Grant } from "src/Grant";
import { resource } from "src/rules/resource";
import type { Held } from "src/types/Held";
import { expect, test } from "vitest";

type Folder = { id: string; team: string; code: string };

const folder = resource<Folder>()({
  can: ["create", "change"],
  roles: { member: ["create", "change"], lead: ["change"] },
  inside: { team: "team" },
  only: { code: { write: ["lead"] } },
});

const grant = new Grant({ resources: { folder } });
const row: Folder = { id: "f1", team: "t1", code: "a" };
const member: Held = { role: "member", on: { type: "team", id: "t1" } };

const as = (lead: Held) =>
  grant.with({ who: { id: "ada" }, held: [member, lead] }).folder;

test("a role on one folder opens its fields, and none of a new one with the same id", () => {
  const here = as({ role: "lead", on: { type: "folder", id: "f1" } });

  expect(here.change(row, { fields: ["code"] })).toEqual({ status: "yes" });
  expect(here.create(row, { fields: ["code"] })).toEqual({
    status: "no",
    because: "field",
    fields: ["code"],
  });
});

test("a role on the team opens the fields of both", () => {
  const above = as({ role: "lead", on: { type: "team", id: "t1" } });

  expect(above.change(row, { fields: ["code"] })).toEqual({ status: "yes" });
  expect(above.create(row, { fields: ["code"] })).toEqual({ status: "yes" });
});
