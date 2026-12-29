import { Grant, me, my, resource } from "@priemskiyyy/grant";
import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

type Person = { id: string; teams: string[] };

type Ticket = {
  id: string;
  team: string | null;
  assignee: string | null;
  state: "open" | "done";
  followers: string[];
  deleted: Date | null;
};

const ticket = resource<Ticket, Person>()({
  can: ["read", "reply"],
  roles: {
    admin: "everything",
    agent: {
      read: [
        { team: null },
        { team: my("teams") },
        { followers: { has: me } },
        { assignee: me },
      ],
      reply: { assignee: me },
    },
  },
  never: {
    read: { deleted: { deleted: { not: null } } },
    reply: { done: { state: "done" } },
  },
  inside: { team: "team" },
});

export const grant = new Grant({ resources: { ticket } });

export const tickets = pgTable("tickets", {
  id: uuid("id").primaryKey(),
  team: text("team"),
  assignee: text("assignee"),
  state: text("state").$type<"open" | "done">().notNull(),
  followers: jsonb("followers").$type<string[]>().notNull(),
  deleted: timestamp("deleted"),
});

export const TABLES = [
  `create table tickets (
    id uuid primary key, team text, assignee text, state text not null,
    followers jsonb not null, deleted timestamp
  )`,
];

const createId = (number: number) =>
  `00000000-0000-4000-8000-${`${number}`.padStart(12, "0")}`;

const row: Ticket = {
  id: createId(0),
  team: "t1",
  assignee: null,
  state: "open",
  followers: [],
  deleted: null,
};

const changes: Partial<Ticket>[] = [
  {},
  { team: null },
  { team: "t2" },
  { team: "t2", assignee: "ada" },
  { team: "t2", followers: ["bob", "ada"] },
  { team: "t2", assignee: "ada", state: "done" },
  { deleted: new Date(0) },
  { team: null, assignee: "ada", deleted: new Date(0) },
];

export const rows: Ticket[] = changes.map((change, index) => ({
  ...row,
  ...change,
  id: createId(index),
}));
