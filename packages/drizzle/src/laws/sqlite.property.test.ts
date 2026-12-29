import { drizzle } from "drizzle-orm/d1";
import { DatabaseSync } from "node:sqlite";
import { createD1 } from "src/laws/createD1.fixture";
import { proveSqlite } from "src/laws/proveSqlite.fixture";
import { RUNS } from "src/laws/runs.fixture";
import { TABLES } from "src/laws/things.sqlite.fixture";
import { beforeAll, test } from "vitest";

const database = new DatabaseSync(":memory:");

let laws: Awaited<ReturnType<typeof proveSqlite>>;

beforeAll(async () => {
  for (const table of TABLES) {
    database.exec(table);
  }

  laws = await proveSqlite(drizzle(createD1(database)), RUNS);
});

test("law 1 in SQLite: every question about one column", () =>
  laws.oneColumn());

test("law 1 in SQLite: random rules", () => laws.random());

test("the query never finds more than the check allows, whatever the types say", () =>
  laws.strays());
