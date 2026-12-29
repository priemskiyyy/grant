import { drizzle } from "drizzle-orm/d1";
import { Miniflare } from "miniflare";
import { proveSqlite } from "src/laws/proveSqlite.fixture";
import { RUNS } from "src/laws/runs.fixture";
import { TABLES } from "src/laws/things.sqlite.fixture";
import { afterAll, beforeAll, test } from "vitest";

/** The D1 of Cloudflare on this machine, with the same `workerd` as there. */
const server = new Miniflare({
  workers: [
    {
      config: {
        name: "grant",
        compatibilityDate: "2026-12-01",
        manifest: {
          mainModule: "worker.mjs",
          modulesRoot: "/",
          modules: {
            "worker.mjs": {
              type: "esm",
              contents: "export default { fetch: () => new Response() };",
            },
          },
        },
        env: { DB: { type: "d1", id: "DB" } },
      },
    },
  ],
});

let laws: Awaited<ReturnType<typeof proveSqlite>>;

beforeAll(async () => {
  const database = await server.getD1Database("DB");

  for (const table of TABLES) {
    await database.prepare(table).run();
  }

  // Every question goes to another process, so there are fewer of them.
  laws = await proveSqlite(drizzle(database), RUNS / 5);
});

afterAll(() => server.dispose());

test("law 1 in D1: every question about one column", () => laws.oneColumn());

test("law 1 in D1: random rules", () => laws.random());

test("the query never finds more than the check allows, whatever the types say", () =>
  laws.strays());
