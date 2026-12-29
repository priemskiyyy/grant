import {
  bigint,
  boolean,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
} from "drizzle-orm/pg-core";
import type { Role } from "src/types/Role";

/** `revision` counts the changes of what somebody may do, so that nobody hears an older answer after a newer one. */
export const people = pgTable("people", {
  id: text().primaryKey(),
  name: text().notNull(),
  revision: integer().notNull().default(1),
});

/** One line for one role in one place. `place` says "everywhere" in full, so that a forgotten one is an error and not a right for everything. */
export const roles = pgTable(
  "roles",
  {
    person: text()
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    role: jsonb().$type<Role["role"]>().notNull(),
    place: jsonb().$type<Role["on"]>().notNull(),
    until: bigint({ mode: "number" }),
  },
  ({ person, role, place }) => [primaryKey({ columns: [person, role, place] })],
);

export const teams = pgTable("teams", {
  id: text().primaryKey(),
  name: text().notNull(),
});

export const tickets = pgTable("tickets", {
  id: text().primaryKey(),
  title: text().notNull(),
  team: text()
    .notNull()
    .references(() => teams.id),
  author: text()
    .notNull()
    .references(() => people.id),
  assignee: text().references(() => people.id),
  state: text({ enum: ["open", "closed"] })
    .notNull()
    .default("open"),
  note: text().notNull().default(""),
});

export const folders = pgTable("folders", {
  id: text().primaryKey(),
  name: text().notNull(),
  team: text()
    .notNull()
    .references(() => teams.id),
  owner: text()
    .notNull()
    .references(() => people.id),
  isLocked: boolean("is_locked").notNull().default(false),
});
