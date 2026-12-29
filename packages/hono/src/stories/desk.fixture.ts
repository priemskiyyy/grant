import { me, my, resource } from "@priemskiyyy/grant";

/** An invented help desk. */
export type Ticket = {
  id: string;
  team: string;
  assignee: string | null;
  author: string;
  state: "open" | "closed";
  isLocked: boolean;
  note: string;
};

export type Person = { id: string; teams: string[] };

const ticket = resource<Ticket, Person>()({
  can: ["create", "read", "reply", "edit", "delete"],
  roles: {
    customer: { create: { author: me }, read: { author: me } },
    agent: {
      create: "always",
      read: "always",
      reply: [{ assignee: me }, { assignee: null, team: my("teams") }],
      edit: "always",
    },
    admin: "everything",
    // They may answer, and see no list and no ticket.
    robot: ["reply"],
  },
  never: { delete: { locked: { isLocked: true } } },
  inside: { team: "team" },
  only: {
    note: { read: ["agent", "admin"], write: ["agent", "admin"] },
    isLocked: { write: ["admin"] },
  },
});

const person = resource<Person, Person>()({
  can: ["read", "rename"],
  roles: { anyone: { read: "always", rename: { id: me } } },
});

/** Nobody can read them, so there is nothing to hide. */
const webhook = resource<{ id: string }, Person>()({
  can: ["send"],
  roles: { admin: ["send"] },
});

export const resources = { ticket, person, webhook };

export const openTicket: Ticket = {
  id: "k1",
  team: "t1",
  assignee: "somebody",
  author: "cy",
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
    author: "somebody",
    state: "closed",
    isLocked: true,
    note: "never pays",
  },
  {
    id: "k3",
    team: "t2",
    assignee: "cy",
    author: "cy",
    state: "open",
    isLocked: false,
    note: "",
  },
];
