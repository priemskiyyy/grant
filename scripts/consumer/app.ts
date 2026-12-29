import { describeDecision } from "@priemskiyyy/grant";
import type { HeldOf, Rights } from "@priemskiyyy/grant";
import {
  createPreview,
  createRecorder,
  describeRecording,
} from "@priemskiyyy/grant-devtools";
import { drizzle } from "@priemskiyyy/grant-drizzle";
import { effect } from "@priemskiyyy/grant-effect";
import { hono } from "@priemskiyyy/grant-hono";
import { http, wake } from "@priemskiyyy/grant-http";
import { simulcast } from "@priemskiyyy/grant-simulcast";
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { attack, matrix, plant } from "@priemskiyyy/grant/testing";
import {
  integer,
  sqliteTable,
  SQLiteSyncDialect,
  text,
} from "drizzle-orm/sqlite-core";
import { Effect } from "effect";
import { Hono } from "hono";
import { grant, locked, mine, resources } from "./grant.ts";

const folders = sqliteTable("folders", {
  id: text().primaryKey(),
  owner: text().notNull(),
  team: text().notNull(),
  isLocked: integer({ mode: "boolean" }).notNull(),
});

const rows = [mine, locked];

// Without a type of its own, so that a declaration has to name what it is.
export const { needs, rights } = hono({
  grant,
  who: ({ req }) => req.header("x-who") ?? null,
});

export const app = new Hono()
  .get("/folders", rights, (context) => {
    const { folder } = context.get("rights");

    const { sql } = new SQLiteSyncDialect().sqlToQuery(
      drizzle(folder.read, folders),
    );

    return context.json({ isAll: !sql.includes("0") });
  })
  .delete(
    "/folders/:id",
    needs(
      "folder.delete",
      ({ req }) => rows.find(({ id }) => id === req.param("id")) ?? null,
    ),
    (context) => context.json({ id: context.get("folder").id }),
  );

export const guard = effect(grant, { who: Effect.succeed("ada") });

const role: HeldOf<typeof resources> = { role: "viewer", on: "everywhere" };
const phone = createTestGrant(resources);
const recorder = createRecorder({ grant: phone.grant });

await phone.become(role);

const seen: Rights<typeof resources> = phone.grant.rights.get();

const ask = async (who: string | null, { id }: { id: string }) => {
  const { status } = await app.request(`/folders/${id}`, {
    method: "DELETE",
    headers: who === null ? {} : { "x-who": who },
  });

  return status;
};

const refused = await Effect.runPromise(
  Effect.flip(guard.provide(guard.needs.folder.delete(locked))),
);

const list = await app.request("/folders", { headers: { "x-who": "bob" } });

console.log(
  JSON.stringify([
    describeDecision(seen.folder.delete(mine)),
    describeRecording(recorder.get()).includes("no, needs editor"),
    await ask("ada", mine),
    await ask("ada", locked),
    await ask("bob", mine),
    await ask(null, mine),
    await list.text(),
    refused._tag,
    typeof createPreview<typeof resources>(
      http({ url: "/rights", listen: [wake()] }),
    ).adapter.load,
    typeof simulcast,
    matrix({
      grant,
      type: "folder",
      row: mine,
      who: { id: "ada" },
      expect: {
        nobody: { read: "role", delete: "role" },
        viewer: { read: "yes", delete: "role" },
        editor: { read: "yes", delete: "yes" },
      },
    }),
    await attack({
      grant,
      type: "folder",
      rows,
      ask: ({ person, action, row }) =>
        grant.with(person.loaded).folder[action](row).status === "yes",
    }),
    (await plant({ resources, type: "folder", check: () => [] })).length > 3,
  ]),
);
