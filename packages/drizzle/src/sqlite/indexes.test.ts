import type { Tree } from "@priemskiyyy/grant";
import { drizzle } from "drizzle-orm/d1";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { DatabaseSync } from "node:sqlite";
import { createD1 } from "src/laws/createD1.fixture";
import { writeWhere } from "src/writeWhere";
import { expect, test } from "vitest";

const indexed = sqliteTable("indexed", {
  id: text("id").primaryKey(),
  team: text("team"),
  size: integer("size"),
});

const database = new DatabaseSync(":memory:");
const db = drizzle(createD1(database));

database.exec("create table indexed (id text primary key, team text, size)");
database.exec("create index indexed_team on indexed (team)");
database.exec("create index indexed_size on indexed (size)");

const explain = (tree: Tree) => {
  const { sql, params } = db
    .select()
    .from(indexed)
    .where(writeWhere({ tree, fields: [], columns: indexed }))
    .toSQL();

  const plan = database
    .prepare(`explain query plan ${sql}`)
    .all(...params.map((value) => `${value}`))
    .map(({ detail }) => `${detail}`)
    .join("\n");

  return [...plan.matchAll(/USING INDEX (\w+)/g)].map(([, name]) => name);
};

test("an index is used for everything that a rule finds", () => {
  expect({
    id: explain({ field: "id", op: "is", value: "1" }),
    team: explain({ field: "team", op: "is", value: "a" }),
    nothing: explain({ field: "team", op: "is", value: null }),
    teams: explain({
      or: ["a", "b"].map((value) => ({ field: "team", op: "is", value })),
    }),
    size: explain({ field: "size", op: "lte", value: 10 }),
    "one of two": explain({
      or: [
        { field: "id", op: "is", value: "1" },
        { field: "team", op: "is", value: "a" },
      ],
    }),
  }).toEqual({
    id: ["sqlite_autoindex_indexed_1"],
    team: ["indexed_team"],
    nothing: ["indexed_team"],
    teams: ["indexed_team"],
    size: ["indexed_size"],
    "one of two": ["sqlite_autoindex_indexed_1", "indexed_team"],
  });
});
