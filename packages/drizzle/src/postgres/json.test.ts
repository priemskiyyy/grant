import { Grant, resource } from "@priemskiyyy/grant";
import { drizzle as connect } from "drizzle-orm/node-postgres";
import { json, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { drizzle } from "src/drizzle";
import { openPostgres } from "src/postgres/openPostgres.fixture";
import { afterAll, expect, test } from "vitest";

const { pool, close } = await openPostgres();
const db = connect({ client: pool });

const notes = pgTable("notes", {
  id: text("id").primaryKey(),
  plain: json("plain").$type<unknown>(),
  compact: jsonb("compact").$type<unknown>(),
});

type Note = { id: string; plain: unknown; compact: unknown };

type Action = "plain" | "no plain" | "compact" | "no compact";

const note = resource<Note>()({
  can: ["plain", "no plain", "compact", "no compact"],
  roles: {
    reader: {
      plain: { plain: { not: null } },
      "no plain": { plain: null },
      compact: { compact: { not: null } },
      "no compact": { compact: null },
    },
  },
});

const rights = new Grant({ resources: { note } }).with({
  who: { id: "ada" },
  held: [{ role: "reader", on: "everywhere" }],
});

afterAll(close);

const list = async (action: Action) => {
  const found = await db
    .select({ id: notes.id })
    .from(notes)
    .where(drizzle(rights.note[action], notes))
    .orderBy(notes.id);

  return found.map(({ id }) => id);
};

test("json is there or not, and no row stops the list of everybody", async () => {
  await pool.query(
    "create table notes (id text primary key, plain json, compact jsonb)",
  );

  const add = async (id: string, compact: string | null, plain = compact) => {
    await pool.query("insert into notes values ($1, $2::json, $3::jsonb)", [
      id,
      plain,
      compact,
    ]);
  };

  // Drizzle 0 reads these once more, and then they are null. So nobody is sure.
  await add("1 unsure", '"null"');
  await add("2 unsure", '"\\u006eul\\u006C"');
  await add("3 unsure", ' "\\t\\u0020null \\n" ');

  await add("4 null", " null ");
  await add("5 null", null);

  await add("6 there", '{"by":"ada"}');
  await add("7 there", '"NULL"');
  await add("8 there", '"a \\"null\\""');
  await add("9 there", '"null and more"');
  // PostgreSQL takes these for `json`, and fails when somebody wants the text of it.
  await add("a there", '"x"', '"a\\u0000b"');
  await add("b there", '"x"', '"a\\ud800b"');

  const there = ["6", "7", "8", "9", "a", "b"].map((id) => `${id} there`);

  expect({
    plain: await list("plain"),
    compact: await list("compact"),
    "no plain": await list("no plain"),
    "no compact": await list("no compact"),
  }).toEqual({
    plain: there,
    compact: there,
    "no plain": ["4 null", "5 null"],
    "no compact": ["4 null", "5 null"],
  });
});
