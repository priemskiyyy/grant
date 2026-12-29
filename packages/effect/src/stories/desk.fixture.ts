import { me, my, resource } from "@priemskiyyy/grant";
import { Schema } from "effect";

/** An invented help desk. */
export const Ticket = Schema.Struct({
  id: Schema.String,
  team: Schema.String,
  assignee: Schema.NullOr(Schema.String),
  state: Schema.Literals(["open", "closed"]),
  isLocked: Schema.Boolean,
  note: Schema.String,
});

export type Ticket = typeof Ticket.Type;

export type Person = { id: string; teams: string[] };

const ticket = resource<Ticket, Person>()({
  can: ["create", "read", "reply", "edit", "delete"],
  roles: {
    customer: { create: { assignee: null }, read: { assignee: me } },
    agent: {
      create: "always",
      read: "always",
      reply: [{ assignee: me }, { assignee: null, team: my("teams") }],
      edit: "always",
    },
    admin: "everything",
    robot: ["reply"],
  },
  never: { delete: { locked: { isLocked: true } } },
  inside: { team: "team" },
  only: {
    note: { read: ["agent", "admin"], write: ["agent", "admin"] },
    isLocked: { write: ["admin"] },
  },
});

export const resources = { ticket };

export const openTicket: Ticket = {
  id: "k1",
  team: "t1",
  assignee: "somebody",
  state: "open",
  isLocked: false,
  note: "calls twice a day",
};

export const tickets: Ticket[] = [
  openTicket,
  {
    id: "k2",
    team: "t1",
    assignee: null,
    state: "closed",
    isLocked: true,
    note: "never pays",
  },
  {
    id: "k3",
    team: "t2",
    assignee: "bob",
    state: "open",
    isLocked: false,
    note: "",
  },
];
