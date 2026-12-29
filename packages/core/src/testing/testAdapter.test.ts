import { createMockAdapter } from "src/mock/createMockAdapter";
import { testAdapter } from "src/testing/testAdapter";
import type { Adapter } from "src/types/Adapter";
import type { AdapterFixture } from "src/types/AdapterFixture";
import type { Held } from "src/types/Held";
import { expect, test } from "vitest";

const who = "ada";

const silent = () => () => {};

/** The mock is an adapter, so it is the first that has to pass. */
const create = (
  change: (adapter: Adapter) => Partial<AdapterFixture> = () => ({}),
) => {
  const server = createMockAdapter();

  server.change({ who: { id: who }, held: [] });

  return {
    adapter: server.adapter,
    who,
    change: (held) => server.change({ who: { id: who }, held }),
    fail: () => server.fail(),
    reconnect: () => server.change({ who: { id: who }, held: [] }),
    ...change(server.adapter),
  } satisfies AdapterFixture;
};

test("the mock keeps every promise", async () => {
  expect(await testAdapter(() => create())).toEqual([]);
});

test("an adapter without `listen` keeps every promise, too", async () => {
  expect(
    await testAdapter(() => create(({ load }) => ({ adapter: { load } }))),
  ).toEqual([]);
});

test("an app may ask by an address and get an id", async () => {
  expect(
    await testAdapter(() => create(() => ({ who: "ada@acme.test", id: who }))),
  ).toEqual([]);
});

const rewrite =
  (
    load: Adapter["load"],
    change: (one: Held, at: number) => Held[],
  ): Adapter["load"] =>
  async (ask) => {
    const answer = await load(ask);

    return { ...answer, held: answer.held.flatMap(change) };
  };

test("an app without roles that somebody put together says so", async () => {
  const createSimple = () =>
    create(({ load, listen = silent }) => ({
      custom: false,
      adapter: {
        listen,
        load: rewrite(load, ({ role, ...rest }) => {
          if (typeof role !== "string") {
            return [];
          }

          return [{ ...rest, role }];
        }),
      },
    }));

  expect(await testAdapter(createSimple)).toEqual([]);
});

const BROKEN: {
  [name: string]: (adapter: Adapter) => Partial<AdapterFixture>;
} = {
  "somebody else": ({ load, listen = silent }) => ({
    adapter: {
      listen,
      load: async (ask) => ({ ...(await load(ask)), who: { id: "bob" } }),
    },
  }),
  "it forgets when a role ends": ({ load, listen = silent }) => ({
    adapter: { listen, load: rewrite(load, ({ role, on }) => [{ role, on }]) },
  }),
  "it knows one role": ({ load, listen = silent }) => ({
    adapter: {
      listen,
      load: rewrite(load, (one, at) => {
        if (at > 0) {
          return [];
        }

        return [one];
      }),
    },
  }),
  "it makes a name of a custom role": ({ load, listen = silent }) => ({
    adapter: {
      listen,
      load: rewrite(load, ({ role, ...rest }) => [
        { ...rest, role: typeof role === "string" ? role : role.name },
      ]),
    },
  }),
  "always the same": ({ listen = silent }) => ({
    adapter: {
      listen,
      load: () => Promise.resolve({ who: { id: who }, held: [], revision: 1 }),
    },
  }),
  "an outage is an empty list": ({ load, listen = silent }) => ({
    adapter: {
      listen,
      load: (ask) =>
        load(ask).catch(() => ({ who: { id: who }, held: [], revision: 1 })),
    },
  }),
  "it hangs when it is stopped": ({ load, listen = silent }) => ({
    adapter: {
      listen,
      load: ({ who: one, signal }) =>
        new Promise((resolve, reject) => {
          setTimeout(() => {
            if (!signal.aborted) {
              load({ who: one, signal }).then(resolve, reject);
            }
          });
        }),
    },
  }),
  "it says nothing": ({ load }) => ({
    adapter: { load, listen: () => () => {} },
  }),
  "it never stops": ({ load, listen = silent }) => ({
    adapter: {
      load,
      listen: (ask) => {
        listen(ask);

        return () => {};
      },
    },
  }),
  "it says nothing when it is back": () => ({ reconnect: () => {} }),
};

test("every broken promise has its words", async () => {
  const said = await Promise.all(
    Object.entries(BROKEN).map(async ([name, change]) => [
      name,
      await testAdapter(() => create(change), { patience: 30 }),
    ]),
  );

  expect(Object.fromEntries(said)).toMatchInlineSnapshot(`
    {
      "always the same": [
        "\`load\` does not say what the server knows",
        "\`load\` forgets when a role ends, so it never does",
        "\`load\` does not give all roles",
        "\`load\` changes a role that somebody put together in the app",
        "an answer after a change has no higher \`revision\`, so Grant takes it for an old one",
        "\`load\` gives an answer although the server cannot be reached, so an outage looks like a person without roles",
      ],
      "an outage is an empty list": [
        "\`load\` gives an answer although the server cannot be reached, so an outage looks like a person without roles",
      ],
      "it forgets when a role ends": [
        "\`load\` forgets when a role ends, so it never does",
      ],
      "it hangs when it is stopped": [
        "\`load\` does not end after it was stopped",
      ],
      "it knows one role": [
        "\`load\` does not give all roles",
      ],
      "it makes a name of a custom role": [
        "\`load\` changes a role that somebody put together in the app",
      ],
      "it never stops": [
        "\`listen\` goes on after it was stopped",
      ],
      "it says nothing": [
        "\`listen\` does not say that something changed",
        "\`listen\` says nothing after a lost connection is back, so what changed meanwhile is never known",
      ],
      "it says nothing when it is back": [
        "\`listen\` says nothing after a lost connection is back, so what changed meanwhile is never known",
      ],
      "somebody else": [
        "\`load\` answers for somebody else",
      ],
    }
  `);
});

test("rights that nobody can read are an error, with the reason", async () => {
  await expect(
    testAdapter(() =>
      create(({ load }) => ({
        adapter: {
          load: async (ask) => ({ ...(await load(ask)), revision: Number.NaN }),
        },
      })),
    ),
  ).rejects.toThrow("without a `revision`");
});
