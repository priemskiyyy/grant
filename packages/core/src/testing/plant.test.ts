import { Grant } from "src/Grant";
import { me } from "src/rules/me";
import { my } from "src/rules/my";
import { resource } from "src/rules/resource";
import { attack } from "src/testing/attack";
import { attackFields } from "src/testing/attackFields";
import { attackList } from "src/testing/attackList";
import { createPeople } from "src/testing/createPeople";
import { createRows } from "src/testing/createRows";
import { matrix } from "src/testing/matrix";
import { plant } from "src/testing/plant";
import { expect, test } from "vitest";

type Bill = {
  id: string;
  team: string;
  author: string;
  amount: number;
  isPaid: boolean;
  iban: string;
};

const resources = {
  bill: resource<Bill, { id: string; limit: number }>()({
    can: ["read", "pay", "delete"],
    roles: {
      boss: "everything",
      clerk: {
        read: "always",
        pay: [
          { author: me, amount: { lte: 100 } },
          { amount: { lte: my("limit") } },
        ],
      },
    },
    never: { delete: { paid: { isPaid: true } } },
    inside: { team: "team" },
    only: { iban: { read: ["clerk"], write: ["boss"] } },
  }),
};

const who = { id: "somebody", limit: 10 };

const row: Bill = {
  id: "b1",
  team: "t1",
  author: "somebody",
  amount: 50,
  isPaid: false,
  iban: "secret",
};

test("a table with one object misses most of what can go wrong", async () => {
  expect(
    await plant({
      resources,
      type: "bill",
      check: (grant) =>
        matrix({
          grant,
          type: "bill",
          who,
          row,
          expect: {
            nobody: { read: "role", pay: "role", delete: "role" },
            clerk: { read: "yes", pay: "yes", delete: "role" },
            boss: { read: "yes", pay: "yes", delete: "yes" },
          },
        }),
    }),
  ).toMatchInlineSnapshot(`
    [
      "bill.pay by clerk: without the way "amount is at most my limit"",
      "bill.pay by clerk: without "author is me"",
      "bill.pay by clerk: without "amount is at most 100"",
      "bill.pay by clerk: "amount is at most 99" and not "amount is at most 100"",
      "bill.pay by clerk: "amount is at most 101" and not "amount is at most 100"",
      "bill.pay by clerk: without "amount is at most my limit"",
      "bill.delete never paid: forgotten",
      "bill inside team: without "team"",
      "bill.iban only read: everybody",
      "bill.iban only read: not clerk",
      "bill.iban only write: everybody",
      "bill.iban only write: also clerk",
    ]
  `);
});

test("a check that asks about one action hears about the mistakes in this one", async () => {
  const check = (grant: Grant<typeof resources>) =>
    matrix({
      grant,
      type: "bill",
      who,
      row,
      expect: {
        nobody: { read: "role", pay: "role", delete: "role" },
        clerk: { read: "yes", pay: "yes", delete: "role" },
        boss: { read: "yes", pay: "yes", delete: "yes" },
      },
    });

  expect(
    await plant({ resources, type: "bill", check, actions: ["delete"] }),
  ).toEqual([
    "bill.delete never paid: forgotten",
    'bill inside team: without "team"',
  ]);
  expect(
    await plant({ resources, type: "bill", check, actions: ["read"] }),
  ).toEqual(['bill inside team: without "team"']);
});

/** What the right rules say to everybody about everything, written down once. */
const describe = (grant: Grant<typeof resources>) =>
  createRows({
    grant,
    type: "bill",
    who,
    rows: [row, { ...row, id: "b2", team: "t2", author: "bob", amount: 5 }],
  }).flatMap((one) =>
    createPeople({ grant, type: "bill", row, who }).map(({ name, loaded }) => {
      const { bill } = grant.with(loaded);

      return `${name}, ${JSON.stringify([
        one,
        bill.read(one),
        bill.pay(one),
        bill.delete(one),
        bill.fields(one),
      ])}`;
    }),
  );

test("the people and the objects that Grant makes notice every mistake", async () => {
  const right = describe(new Grant({ resources }));

  expect(
    await plant({
      resources,
      type: "bill",
      check: (grant) => describe(grant).filter((line) => !right.includes(line)),
    }),
  ).toEqual([]);
});

test("an attack brings the people of the right rules, so it notices a forgotten team", async () => {
  const server = new Grant({ resources });

  expect(
    await plant({
      resources,
      type: "bill",
      check: (grant) => {
        const rows = createRows({
          grant,
          type: "bill",
          who,
          rows: [row, { ...row, id: "b2", team: "t2", author: "bob" }],
        });

        return attack({
          grant,
          type: "bill",
          who,
          rows,
          ask: ({ person, action, row: one }) =>
            server.with(person.loaded).bill[action](one).status === "yes",
        });
      },
      // Those are for `attackFields`.
      except: [
        "bill.iban only read: everybody",
        "bill.iban only read: not clerk",
        "bill.iban only write: everybody",
        "bill.iban only write: also clerk",
      ],
    }),
  ).toEqual([]);
});

test("a test that throws has noticed something", async () => {
  const seen: string[] = [];

  expect(
    await plant({
      resources,
      type: "bill",
      check: (grant) => {
        seen.push(JSON.stringify(grant.list()));

        if (seen.length > 1) {
          throw new Error("not the same");
        }

        return [];
      },
    }),
  ).toEqual([]);
  expect(seen.length).toBeGreaterThan(10);
});

test("a red test proves nothing", async () => {
  expect(
    await plant({ resources, type: "bill", check: () => ["it is red"] }),
  ).toEqual([
    "your check has to pass before anything can be planted, and it says:",
    "it is red",
  ]);
});

test("a mistake that you looked at is not named again, and one that is noticed now is", async () => {
  const all = await plant({ resources, type: "bill", check: () => [] });
  const [first = "", ...rest] = all;

  expect(
    await plant({ resources, type: "bill", check: () => [], except: [first] }),
  ).toEqual(rest);
  expect(
    await plant({
      resources,
      type: "bill",
      check: () => [],
      except: [...all, "bill.fly by boss: always"],
    }),
  ).toEqual([
    "bill.fly by boss: always: this is in `except`, and your check notices it",
  ]);
});

test("a mistake that was noticed asks your server nothing more", async () => {
  const asked: number[] = [];

  const check = async (grant: Grant<typeof resources>) => {
    let requests = 0;

    const count = <Answer>(answer: Answer) => {
      requests += 1;

      return answer;
    };

    const rows = [row];

    // A server that does everything wrong.
    await attack({
      ...{ grant, type: "bill", who, rows, actions: ["read"] },
      ask: ({ person }) => count(person.loaded.held.length === 0),
    });
    await attackList({
      ...{ grant, type: "bill", who, rows, action: "read" },
      ask: () => count(["b9"]),
    });
    await attackFields({
      ...{ grant, type: "bill", who, rows, action: "read" },
      ask: () => count({ id: "b1" }),
    });
    asked.push(requests);

    return [];
  };

  await plant({ resources, type: "bill", check });

  const [all = 0, ...planted] = asked;

  expect(all).toBeGreaterThan(20);
  expect(new Set(planted)).toEqual(new Set([3]));
});
