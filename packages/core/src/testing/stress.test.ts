import { Grant } from "src/Grant";
import { me } from "src/rules/me";
import { resource } from "src/rules/resource";
import { stress } from "src/testing/stress";
import type { Held } from "src/types/Held";
import { expect, test } from "vitest";

type Doc = { id: string; team: string; author: string };

const resources = {
  doc: resource<Doc>()({
    can: ["read", "delete"],
    roles: {
      admin: "everything",
      viewer: ["read"],
      anyone: { read: { author: me } },
    },
    inside: { team: "team" },
  }),
};

const grant = new Grant({ resources });
const type = "doc";

const rows: Doc[] = [
  { id: "d1", team: "t1", author: "ada" },
  { id: "d2", team: "t2", author: "bob" },
];

const pause = () => new Promise<void>((resolve) => setImmediate(resolve));

/** A server with a cache, the way that people write one. */
const createServer = ({
  cache,
}: {
  cache: "none" | "kept" | "shared" | "raced" | "cleared";
}) => {
  const table = new Map<string, Held[]>();
  const cached = new Map<string, Held[]>();

  const load = async (who: string) => {
    // Slower than a change, so a request that came first may see what changed after it.
    await pause();
    await pause();

    const held = table.get(who) ?? [];

    await pause();

    return held;
  };

  const loadCached = async (who: string) => {
    if (cache === "none") {
      return load(who);
    }

    const key = cache === "shared" ? "rights" : who;
    const known = cached.get(key);

    if (known !== undefined) {
      return known;
    }

    const held = await load(who);

    if (cache !== "cleared") {
      cached.set(key, held);
    }

    return held;
  };

  return {
    become: async ({
      who,
      person,
    }: {
      who: string;
      person: { loaded: { held: Held[] } };
    }) => {
      await pause();
      table.set(who, person.loaded.held);

      if (cache !== "kept") {
        cached.clear();
      }
    },

    ask: async ({
      who,
      action,
      row,
    }: {
      who: string;
      action: "read" | "delete";
      row: Doc;
    }) => {
      const held = await loadCached(who);

      return (
        grant.with({ who: { id: who }, held }).doc[action](row).status === "yes"
      );
    },
  };
};

test("a server that reads the roles each time passes", async () => {
  expect(
    await stress({ grant, type, rows, ...createServer({ cache: "none" }) }),
  ).toEqual([]);
});

test("a cache that nobody clears", async () => {
  expect(
    await stress({ grant, type, rows, ...createServer({ cache: "kept" }) }),
  ).toMatchInlineSnapshot(`
    [
      "bob could not delete d1 as admin of this doc",
      "seed 7, and the shortest history that still fails:",
      "1. bob becomes admin of this doc",
      "2. everything that runs comes to its end",
      "3. bob asks to delete d1",
    ]
  `);
});

test("a cache that forgot whose rights it has", async () => {
  expect(
    await stress({ grant, type, rows, ...createServer({ cache: "shared" }) }),
  ).toMatchInlineSnapshot(`
    [
      "ada could read d2 as somebody without a role",
      "seed 12, and the shortest history that still fails:",
      "1. bob becomes viewer of the team",
      "2. bob asks to read d1",
      "3. everything that runs comes to its end",
      "4. ada asks to read d2",
    ]
  `);
});

test("a cache that is cleared while somebody loads the old roles into it", async () => {
  expect(
    await stress({ grant, type, rows, ...createServer({ cache: "raced" }) }),
  ).toMatchInlineSnapshot(`
    [
      "ada could not delete d2 as admin of this doc",
      "seed 61, and the shortest history that still fails:",
      "1. ada asks to read d2",
      "2. ada becomes admin of another team",
      "3. ada becomes admin of this doc",
      "4. everything that runs comes to its end",
      "5. ada asks to delete d2",
    ]
  `);
});

test("a server that never asks", async () => {
  expect(
    await stress({
      grant,
      type,
      rows,
      actions: ["delete"],
      become: () => {},
      ask: () => true,
    }),
  ).toMatchInlineSnapshot(`
    [
      "bob could delete d1 as somebody without a role",
      "seed 1, and the shortest history that still fails:",
      "1. bob asks to delete d1",
    ]
  `);
});

test("the same seed finds the same mistake", async () => {
  const play = (seed: number) =>
    stress({ grant, type, rows, seed, ...createServer({ cache: "raced" }) });

  const first = await play(1);
  const found = Number(/seed (\d+)/.exec(first.join())?.[1]);

  expect(await play(found)).toEqual(first);
});

test("what your server throws is no answer", async () => {
  const server = createServer({ cache: "none" });

  await expect(
    stress({
      grant,
      type,
      rows,
      ...server,
      ask: () => Promise.reject(new Error("the database is down")),
    }),
  ).rejects.toThrow("the database is down");
});

test("only what you name is asked, by whom you name", async () => {
  const asked = new Set<string>();

  expect(
    await stress({
      grant,
      type,
      rows,
      actions: ["delete"],
      users: ["u1"],
      runs: 5,
      steps: 5,
      become: () => {},
      ask: ({ who, action }) => {
        asked.add(`${who} ${action}`);

        return false;
      },
      people: [
        {
          name: "a viewer",
          loaded: {
            who: { id: "x" },
            held: [{ role: "viewer", on: "everywhere" }],
          },
        },
      ],
    }),
  ).toEqual([]);
  expect([...asked]).toEqual(["u1 delete"]);
});

test("nobody is no proof", async () => {
  expect(
    await stress({ grant, type, rows: [], ...createServer({ cache: "kept" }) }),
  ).toEqual(["nobody asked for anything, so this proves nothing"]);
});

test.each([
  { runs: 0 },
  { steps: 0 },
  { runs: NaN },
  { runs: 1, steps: 1, seed: 3 },
])("%j asks for nothing, and that is no proof", async (options) => {
  let asked = 0;

  expect(
    await stress({
      grant,
      type,
      rows,
      ...options,
      become: () => {},
      ask: () => {
        asked += 1;

        return true;
      },
    }),
  ).toEqual(["nobody asked for anything, so this proves nothing"]);
  expect(asked).toBe(0);
});
