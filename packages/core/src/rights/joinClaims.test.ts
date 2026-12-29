import { Grant } from "src/Grant";
import { my } from "src/rules/my";
import { resource } from "src/rules/resource";
import { expect, test } from "vitest";

type Ticket = { id: string; team: string; desk: string };

const ticket = resource<Ticket, { id: string; desks: string[] }>()({
  can: ["read"],
  roles: { agent: { read: { desk: my("desks") } }, admin: "everything" },
  inside: { team: "team" },
});

const grant = new Grant({ resources: { ticket } });

test("a role in many places brings its rule once, and not once for each place", () => {
  const rights = grant.with({
    who: { id: "ada", desks: ["d1", "d2"] },
    held: [
      { role: "agent", on: { type: "team", id: "t1" } },
      { role: "agent", on: { type: "team", id: "t2" } },
      { role: "admin", on: { type: "team", id: "t3" } },
    ],
  });

  expect(rights.ticket.read.where()).toEqual({
    or: [
      {
        and: [
          {
            or: [
              { field: "team", op: "is", value: "t1" },
              { field: "team", op: "is", value: "t2" },
            ],
          },
          {
            or: [
              { field: "desk", op: "is", value: "d1" },
              { field: "desk", op: "is", value: "d2" },
            ],
          },
        ],
      },
      { field: "team", op: "is", value: "t3" },
    ],
  });
});

test("a question names what it looks at, also for somebody without rights", () => {
  const nobody = grant.with({ who: null, held: [] });

  expect([...nobody.ticket.read.needs].sort()).toEqual(["desk", "id", "team"]);
});
