import { me, my, resource } from "@priemskiyyy/grant";

export type Ticket = { id: string; team: string; assignee: string | null };

export type Person = { id: string; teams: string[] };

const ticket = resource<Ticket, Person>()({
  can: ["read", "reply", "close"],
  roles: {
    customer: { read: { assignee: me } },
    agent: { read: "always", reply: [{ assignee: me }, { team: my("teams") }] },
    admin: "everything",
  },
  inside: { team: "team" },
});

export const resources = { ticket };

export const tickets: Ticket[] = [
  { id: "k1", team: "t1", assignee: "ada" },
  { id: "k2", team: "t2", assignee: null },
];
