import { Grant, me, resource } from "@priemskiyyy/grant";
import { getTableColumns } from "drizzle-orm";
import * as next from "drizzle-orm-1/pg-core";
import * as pg from "drizzle-orm/pg-core";
import * as sqlite from "drizzle-orm/sqlite-core";
import { drizzle } from "src/drizzle";

type Doc = {
  id: string;
  team: string | null;
  size: number;
  state: "open" | "done";
  tags: string[];
  created: Date;
};

const tags = Object.freeze(["new"]);

/** With a list that nobody can change. */
type Frozen = { id: string; tags: typeof tags };

const doc = resource<Doc>()({
  can: ["read"],
  roles: { viewer: { read: { tags: { has: me } } } },
  inside: { team: "team" },
});

const frozen = resource<Frozen>()({
  can: ["read"],
  roles: { viewer: { read: { tags: { has: me } } } },
});

const grant = new Grant({ resources: { doc, frozen } });
const frozenRead = grant.with({ who: null, held: [] }).frozen.read;
const { read } = grant.with({ who: null, held: [] }).doc;

const docs = pg.pgTable("docs", {
  id: pg.uuid("id").primaryKey(),
  team: pg.text("team"),
  size: pg.integer("size").notNull(),
  state: pg.text("state").$type<"open" | "done">().notNull(),
  tags: pg.text("tags").array().notNull(),
  created: pg.timestamp("created").notNull(),
  title: pg.text("title"),
});

const nextDocs = next.pgTable("docs", {
  id: next.uuid("id").primaryKey(),
  tags: next.text("tags").array().notNull(),
  created: next.timestamp("created").notNull(),
});

const view = pg.pgView("view").as((builder) => builder.select().from(docs));

const lite = sqlite.sqliteTable("docs", {
  id: sqlite.text("id").primaryKey(),
  tags: sqlite.text("tags", { mode: "json" }).$type<string[]>().notNull(),
});

const wrong = pg.pgTable("wrong", {
  number: pg.integer("number"),
  large: pg.bigint("large", { mode: "bigint" }),
  written: pg.numeric("written"),
  json: pg.jsonb("json"),
  title: pg.text("title"),
  day: pg.date("day"),
});

/** Never run: only the types are asked. */
export const contracts = [
  // A table, also with more columns than the rules know.
  () => drizzle(read, docs),

  // The next Drizzle, whose columns are other classes.
  () => drizzle(read, nextDocs),

  () => drizzle(read, view),

  () => drizzle(read, lite),

  () => drizzle(frozenRead, docs),

  () =>
    drizzle(frozenRead, {
      id: docs.id,
      // @ts-expect-error a number is no list, also not of a list that nobody can change
      tags: wrong.number,
    }),

  // A field from another table.
  () => drizzle(read, { ...getTableColumns(docs), team: wrong.title }),

  // A rule cannot compare a date, so any column of it is fine.
  () => drizzle(read, { created: wrong.day }),

  () =>
    drizzle(read, {
      ...getTableColumns(docs),
      // @ts-expect-error a number is never one of these ids
      id: wrong.number,
    }),

  () =>
    drizzle(read, {
      ...getTableColumns(docs),
      // @ts-expect-error a bigint and a number are never the same
      size: wrong.large,
    }),

  () =>
    drizzle(read, {
      ...getTableColumns(docs),
      // @ts-expect-error without `mode: "number"` it is read as text
      size: wrong.written,
    }),

  () =>
    drizzle(read, {
      ...getTableColumns(docs),
      // @ts-expect-error nobody said what is in this JSON
      tags: wrong.json,
    }),

  () =>
    drizzle(read, {
      ...getTableColumns(docs),
      // @ts-expect-error a list and one value
      tags: wrong.title,
    }),

  // @ts-expect-error no column of this table is a field of the rules
  () => drizzle(read, wrong),

  // @ts-expect-error the whole resource, and not one question about it
  () => drizzle(grant.with({ who: null, held: [] }).doc, docs),
];
