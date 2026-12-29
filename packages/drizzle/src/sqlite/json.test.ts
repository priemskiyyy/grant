import { Grant, resource } from "@priemskiyyy/grant";
import { drizzle as connect } from "drizzle-orm/d1";
import { blob, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { DatabaseSync } from "node:sqlite";
import { drizzle } from "src/drizzle";
import { createD1 } from "src/laws/createD1.fixture";
import { expect, test } from "vitest";

/** Deeper than SQLite reads, and JavaScript does. */
const DEEP = `${"[".repeat(1100)}${"]".repeat(1100)}`;

const notes = sqliteTable("notes", {
  id: text("id").primaryKey(),
  text: blob("text", { mode: "json" }).$type<unknown>(),
});

const note = resource<{ id: string; text: unknown }>()({
  can: ["read", "fill"],
  roles: { reader: { read: { text: { not: null } }, fill: { text: null } } },
});

const rights = new Grant({ resources: { note } }).with({
  who: { id: "ada" },
  held: [{ role: "reader", on: "everywhere" }],
});

test("json in a blob is there or not, and no row stops the list of everybody", async () => {
  const database = new DatabaseSync(":memory:");
  const db = connect(createD1(database));

  database.exec("create table notes (id text primary key, text blob)");

  const add = (id: string, value: string | null) => {
    database
      .prepare("insert into notes values (?, ?)")
      .run(id, value === null ? null : new TextEncoder().encode(value));
  };

  const list = async (action: "read" | "fill") => {
    const found = await db
      .select({ id: notes.id })
      .from(notes)
      .where(drizzle(rights.note[action], notes))
      .orderBy(notes.id);

    return found.map(({ id }) => id);
  };

  add("1 null", "\t null \n");
  add("2 null", null);
  add("3 there", '{"by":"ada"}');
  add("4 there", '"null"');
  add("5 there", DEEP);
  // Null for some decoders, and a mistake for others.
  add("6 unsure", "\uFEFFnull");
  add("7 there, and broken", "{oops");

  expect(await list("fill")).toEqual(["1 null", "2 null"]);
  expect(await list("read")).toEqual([
    "3 there",
    "4 there",
    "5 there",
    "7 there, and broken",
  ]);
});

test("a list of JSON is asked what it has, and no row stops the list of everybody", async () => {
  const database = new DatabaseSync(":memory:");
  const db = connect(createD1(database));

  const lists = sqliteTable("lists", {
    id: text("id").primaryKey(),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull(),
  });

  const list = resource<{ id: string; tags: string[] }>()({
    can: ["read"],
    roles: { reader: { read: { tags: { has: "a" } } } },
  });

  const { read } = new Grant({ resources: { list } }).with({
    who: { id: "ada" },
    held: [{ role: "reader", on: "everywhere" }],
  }).list;

  database.exec("create table lists (id text primary key, tags text)");

  const add = database.prepare("insert into lists values (?, ?)");

  add.run("1 has it", '["b","a"]');
  add.run("2 without", '["b"]');
  add.run("3 deep", DEEP);
  add.run("4 broken", '["a"');

  const found = await db
    .select({ id: lists.id })
    .from(lists)
    .where(drizzle(read, lists));

  expect(found).toEqual([{ id: "1 has it" }]);
});
