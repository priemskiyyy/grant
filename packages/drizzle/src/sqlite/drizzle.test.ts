import { Grant, me, resource } from "@priemskiyyy/grant";
import { drizzle as connect } from "drizzle-orm/d1";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { DatabaseSync } from "node:sqlite";
import { drizzle } from "src/drizzle";
import { createD1 } from "src/laws/createD1.fixture";
import { expect, test } from "vitest";

type Doc = { id: string; team: string; author: string };

const doc = resource<Doc>()({
  can: ["read"],
  roles: { writer: { read: { author: me } }, reader: ["read"] },
  inside: { team: "team" },
});

const grant = new Grant({ resources: { doc } });

const docs = sqliteTable("docs", {
  id: text("id").primaryKey(),
  team: text("team").notNull(),
  author: text("author").notNull(),
});

test("somebody in a thousand teams asks with a few parameters, because D1 takes a hundred", async () => {
  const database = new DatabaseSync(":memory:");
  const db = connect(createD1(database));

  database.exec("create table docs (id text, team text, author text)");

  await db.insert(docs).values([
    { id: "d1", team: "t7", author: "bob" },
    { id: "d2", team: "t2000", author: "ada" },
    { id: "d3", team: "T7", author: "bob" },
  ]);

  const { read } = grant.with({
    who: { id: "ada" },
    held: Array.from({ length: 1000 }, (_, index) => ({
      role: "reader",
      on: { type: "team", id: `t${index}` },
    })),
  }).doc;

  const where = drizzle(read, docs);
  const { params } = db.select().from(docs).where(where).toSQL();

  expect(params).toHaveLength(2);
  expect(await db.select().from(docs).where(where)).toEqual([
    { id: "d1", team: "t7", author: "bob" },
  ]);
});
