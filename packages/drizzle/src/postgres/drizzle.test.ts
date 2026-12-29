import { attackList } from "@priemskiyyy/grant/testing";
import type { SQL } from "drizzle-orm";
import { drizzle as connect } from "drizzle-orm/node-postgres";
import { drizzle as connectOther } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { drizzle } from "src/drizzle";
import { openPostgres } from "src/postgres/openPostgres.fixture";
import { grant, rows, TABLES, tickets } from "src/postgres/tickets.fixture";
import { afterAll, beforeAll, expect, test } from "vitest";

const { url, pool, close } = await openPostgres();
const client = postgres(url);

const db = connect({ client: pool });
const other = connectOther({ client });

const readIds = async (where: SQL) =>
  (await db.select({ id: tickets.id }).from(tickets).where(where)).map(
    ({ id }) => id,
  );

const readOtherIds = async (where: SQL) =>
  (await other.select({ id: tickets.id }).from(tickets).where(where)).map(
    ({ id }) => id,
  );

beforeAll(async () => {
  for (const table of TABLES) {
    await pool.query(table);
  }

  await db.insert(tickets).values(rows);
});

afterAll(async () => {
  await client.end();
  await close();
});

const lists = { pg: readIds, "postgres.js": readOtherIds };

test.each(Object.entries(lists))(
  "everybody sees the tickets that the rules allow, with %s",
  async (_, list) => {
    const who = { id: "ada", teams: ["t1"] };

    const read = await attackList({
      grant,
      type: "ticket",
      rows,
      who,
      action: "read",
      ask: ({ person }) =>
        list(drizzle(grant.with(person.loaded).ticket.read, tickets)),
    });

    const reply = await attackList({
      grant,
      type: "ticket",
      rows,
      who,
      action: "reply",
      ask: ({ person }) =>
        list(drizzle(grant.with(person.loaded).ticket.reply, tickets)),
    });

    expect([...read, ...reply]).toEqual([]);
  },
);

test("the query of an agent, and of somebody without rights", () => {
  const agent = grant.with({
    who: { id: "ada", teams: ["t1", "t2"] },
    held: [{ role: "agent", on: "everywhere" }],
  });

  const nobody = grant.with({ who: { id: "eve", teams: [] }, held: [] });

  const write = (where: SQL) =>
    db.select({ id: tickets.id }).from(tickets).where(where).toSQL();

  expect(write(drizzle(agent.ticket.read, tickets))).toEqual({
    params: ['{"t1","t2"}', '["ada"]', "ada"],
    sql: `select "id" from "tickets" where ((("tickets"."team" is null or "tickets"."team" = any($1::text::text[])) or (jsonb_typeof("tickets"."followers") = 'array' and "tickets"."followers" @> $2::text::jsonb) or "tickets"."assignee" = $3::text) and "tickets"."deleted" is null)`,
  });
  expect(write(drizzle(agent.ticket.reply, tickets))).toEqual({
    params: ["ada", "done"],
    sql: `select "id" from "tickets" where ("tickets"."assignee" = $1::text and ("tickets"."state" is null or "tickets"."state" <> $2::text))`,
  });
  expect(write(drizzle(nobody.ticket.read, tickets))).toEqual({
    params: [],
    sql: `select "id" from "tickets" where 1 = 0`,
  });
});

test("a role in a thousand teams is one parameter", () => {
  const rights = grant.with({
    who: { id: "ada", teams: [] },
    held: Array.from({ length: 1000 }, (_, index) => ({
      role: "admin",
      on: { type: "team", id: `t${index}` },
    })),
  });

  const { params } = db
    .select()
    .from(tickets)
    .where(drizzle(rights.ticket.read, tickets))
    .toSQL();

  expect(params).toHaveLength(1);
});
