import { Grant } from "src/Grant";
import { every } from "src/rights/every";
import { some } from "src/rights/some";
import { my } from "src/rules/my";
import { me } from "src/rules/me";
import { resource } from "src/rules/resource";
import { attack } from "src/testing/attack";
import { attackFields } from "src/testing/attackFields";
import { attackList } from "src/testing/attackList";
import { createPeople } from "src/testing/createPeople";
import { createRows } from "src/testing/createRows";
import { stress } from "src/testing/stress";
import { holds } from "src/trees/holds";
import type { Held } from "src/types/Held";
import type { HeldOf } from "src/types/HeldOf";
import type { TestPerson } from "src/types/TestPerson";
import { expect, test } from "vitest";

type Ticket = {
  id: string;
  team: string;
  assignee: string | null;
  size: number;
  isLocked: boolean;
  watchers: string[];
  note: string;
};

const resources = {
  ticket: resource<Ticket, { id: string; limit?: number }>()({
    can: ["create", "read", "change", "delete"],
    roles: {
      admin: "everything",
      agent: {
        create: "always",
        read: "always",
        change: [{ assignee: me }, { size: { lte: my("limit") } }],
      },
      anyone: { read: { watchers: { has: me } } },
    },
    never: { delete: { locked: { isLocked: true } } },
    inside: { team: "team" },
    only: { note: { read: ["agent"], write: [] } },
  }),
};

const grant = new Grant({ resources });

const mine: Ticket = {
  id: "k1",
  team: "t1",
  assignee: "somebody",
  size: 5,
  isLocked: false,
  watchers: [],
  note: "secret",
};

const other: Ticket = {
  ...mine,
  id: "k2",
  team: "t2",
  assignee: null,
  size: 50,
  watchers: ["somebody"],
};

const who = { id: "somebody", limit: 10 };
const rows = createRows({ grant, type: "ticket", rows: [mine, other], who });

test("the people who come to a real server", () => {
  const people = createPeople({
    grant,
    type: "ticket",
    row: mine,
    custom: [{ name: "Night shift", can: ["ticket.read"] }],
  });

  expect(people.map(({ name }) => name)).toMatchInlineSnapshot(`
    [
      "a guest",
      "somebody without a role",
      "admin everywhere",
      "admin of this ticket",
      "admin of another ticket",
      "admin of the team",
      "admin of another team",
      "admin of a team with the id of this ticket",
      "admin until yesterday",
      "agent everywhere",
      "agent of this ticket",
      "agent of another ticket",
      "agent of the team",
      "agent of another team",
      "agent of a team with the id of this ticket",
      "agent until yesterday",
      "Night shift everywhere",
      "Night shift of this ticket",
      "Night shift of another ticket",
      "Night shift of the team",
      "Night shift of another team",
      "Night shift of a team with the id of this ticket",
      "Night shift until yesterday",
      "Night shift of this ticket and agent of another ticket",
      "Night shift of this ticket and admin of another ticket",
      "Night shift of the team and agent of another team",
      "Night shift of the team and admin of another team",
    ]
  `);
  expect(new Set(people.map(({ loaded }) => JSON.stringify(loaded))).size).toBe(
    people.length,
  );
});

test("an object in two teams has two right ones", () => {
  const inside = {
    doc: resource<{ id: string; teams: string[] }>()({
      can: ["read"],
      roles: { editor: ["read"] },
      inside: { team: { has: "teams" } },
    }),
  };

  expect(
    createPeople({
      grant: { resources: inside },
      type: "doc",
      row: { id: "d1", teams: ["t1", "t2"] },
    }).map(({ name }) => name),
  ).toEqual(
    expect.arrayContaining(["editor of the team t1", "editor of the team t2"]),
  );
});

test("without a role to give, only two people come", () => {
  const names = createPeople({
    grant: {
      resources: {
        page: resource<{ id: string }>()({
          can: ["read"],
          roles: { anyone: "everything" },
        }),
      },
    },
    type: "page",
    row: { id: "p1" },
  }).map(({ name }) => name);

  expect(names).toEqual(["a guest", "somebody without a role"]);
});

test("a folder inside of a folder has another folder only once", () => {
  const names = createPeople({
    grant: {
      resources: {
        folder: resource<{ id: string; parent: string }>()({
          can: ["read"],
          roles: { editor: ["read"] },
          inside: { folder: "parent" },
        }),
      },
    },
    type: "folder",
    row: { id: "f1", parent: "f0" },
  }).map(({ name }) => name);

  expect(names).toContain("editor of the folder");
  expect(names.filter((name) => name === "editor of another folder")).toEqual([
    "editor of another folder",
  ]);
});

test("more objects, each with one field where a rule changes its mind", () => {
  expect(rows.slice(0, 2)).toEqual([mine, other]);

  expect(
    rows.slice(2).map(({ id, ...row }) => {
      const source = id.startsWith("k1") ? mine : other;

      return `${id}: ${JSON.stringify(
        Object.fromEntries(
          Object.entries(row).filter(
            ([field, value]) =>
              JSON.stringify(value) !==
              JSON.stringify(Reflect.get(source, field)),
          ),
        ),
      )}`;
    }),
  ).toMatchInlineSnapshot(`
    [
      "k1-1: {"assignee":null}",
      "k1-2: {"size":50}",
      "k1-3: {"size":9}",
      "k1-4: {"size":10}",
      "k1-5: {"size":11}",
      "k1-6: {"watchers":["somebody"]}",
      "k1-7: {"isLocked":true}",
      "k1-8: {"team":"t2"}",
      "k2-9: {"assignee":"somebody"}",
      "k2-10: {"size":5}",
      "k2-11: {"size":9}",
      "k2-12: {"size":10}",
      "k2-13: {"size":11}",
      "k2-14: {"watchers":[]}",
      "k2-15: {"isLocked":true}",
      "k2-16: {"team":"t1"}",
    ]
  `);
});

test("a fact that the person does not have gives no object", () => {
  const made = createRows({
    grant,
    type,
    rows: [mine],
    who: { id: "somebody" },
  });

  expect(made.map(({ size }) => size)).toEqual(made.map(() => mine.size));
});

test("a new object gets the id that your database wants", () => {
  const made = createRows({
    grant,
    type: "ticket",
    rows: [mine],
    who,
    id: ({ team }, index) => `${team}/${index}`,
  });

  expect(made.map(({ id }) => id).slice(0, 3)).toEqual(["k1", "t1/1", "t1/2"]);
});

const type = "ticket";

const OK: {
  grant: typeof grant;
  type: "ticket";
  rows: Ticket[];
  who: { id: string; limit: number };
} = { grant, type, rows, who };

test("a server that asks the same rules passes", async () => {
  expect(
    await attack({
      ...OK,
      moves: { change: [{ team: "t2" }, { note: "mine" }] },
      ask: ({ person, action, row, next }) => {
        const rights = grant.with(person.loaded).ticket[action];

        if (next === null) {
          return rights(row).status === "yes";
        }

        const fields: "note"[] = next.note === row.note ? [] : ["note"];

        return (
          every(rights(row, { fields }), rights(next, { fields })).status ===
          "yes"
        );
      },
    }),
  ).toEqual([]);

  expect(
    await attackList({
      ...OK,
      action: "read",
      ask: async ({ person }) => {
        const where = grant.with(person.loaded).ticket.read.where();

        return rows.flatMap((row) => {
          if (!holds(where, row)) {
            return [];
          }

          return [row.id];
        });
      },
    }),
  ).toEqual([]);

  expect(
    await attackFields({
      ...OK,
      action: "read",
      ask: ({ person, row }) => {
        const { ticket } = grant.with(person.loaded);

        if (ticket.read(row).status !== "yes") {
          return null;
        }

        return ticket.pick(row);
      },
    }),
  ).toEqual([]);
});

test("attack names who could do what", async () => {
  const problems = await attack({
    grant,
    type: "ticket",
    rows: [mine],
    who,
    actions: ["change"],
    moves: { change: [{ team: "t2" }, { note: "mine" }] },
    // Signed in is enough, and nobody asks about the team that it goes to.
    ask: ({ person, row }) => {
      const { ticket } = grant.with(person.loaded);

      return some(ticket.change(row), ticket.delete(row)).status === "yes";
    },
  });

  expect(problems).toMatchInlineSnapshot(`
    [
      "admin of the team could change k1 with {"team":"t2"}",
      "agent everywhere could change k1 with {"note":"mine"}",
      "agent of this ticket could change k1 with {"note":"mine"}",
      "agent of the team could change k1 with {"team":"t2"}",
      "agent of the team could change k1 with {"note":"mine"}",
      "agent of this ticket and admin of another ticket could change k1 with {"note":"mine"}",
      "agent of the team and admin of another team could change k1 with {"team":"t2"}",
      "agent of the team and admin of another team could change k1 with {"note":"mine"}",
    ]
  `);
});

test("attack names who could not", async () => {
  expect(
    await attack({
      ...OK,
      rows: [mine],
      actions: ["delete"],
      ask: () => false,
    }),
  ).toMatchInlineSnapshot(`
    [
      "admin everywhere could not delete k1",
      "admin of this ticket could not delete k1",
      "admin of the team could not delete k1",
    ]
  `);
});

test("attackList finds a list that shows too much, too little, or something twice", async () => {
  const problems = await attackList({
    grant,
    type,
    rows: [mine, other],
    action: "read",
    people: [
      { name: "a guest", loaded: { who: null, held: [] } },
      { name: "a guest", loaded: { who: null, held: [] } },
      {
        name: "an agent",
        loaded: { who, held: [{ role: "agent", on: "everywhere" }] },
      },
    ],
    ask: ({ person }) => {
      if (person.name === "a guest") {
        return ["k2", "x9"];
      }

      return ["k1", "k1"];
    },
  });

  expect(problems).toMatchInlineSnapshot(`
    [
      "a guest sees k2",
      "a guest sees x9, which is not in \`rows\`",
      "an agent sees k1 twice",
      "an agent does not see k2",
    ]
  `);
});

test("attackFields finds a route that forgot `pick`", async () => {
  const problems = await attackFields({
    grant,
    type: "ticket",
    action: "read",
    rows: [other],
    people: [
      { name: "somebody", loaded: { who: { id: "somebody" }, held: [] } },
      { name: "a guest", loaded: { who: null, held: [] } },
      {
        name: "an agent",
        loaded: { who, held: [{ role: "agent", on: "everywhere" }] },
      },
      {
        name: "an admin",
        loaded: { who, held: [{ role: "admin", on: "everywhere" }] },
      },
    ],
    ask: ({ person, row }) => {
      if (person.name === "an agent") {
        return null;
      }

      if (person.name === "an admin") {
        return { id: row.id };
      }

      return row;
    },
  });

  expect(problems).toMatchInlineSnapshot(`
    [
      "somebody sees \`note\` of k2",
      "a guest sees k2",
      "an agent does not see k2",
      "an admin does not see \`team\` of k2",
      "an admin does not see \`assignee\` of k2",
      "an admin does not see \`size\` of k2",
      "an admin does not see \`isLocked\` of k2",
      "an admin does not see \`watchers\` of k2",
      "an admin does not see \`note\` of k2",
    ]
  `);
});

/** What people write by hand, with a table of roles. Each of them is right for whoever has one role. */
const HOMEMADE: {
  mistake: string;
  may: (
    held: HeldOf<typeof resources>[],
    action: string,
    row: Ticket,
  ) => boolean;
  attack: string[];
  attackList: string[];
  /** One line of the shortest history. */
  stress: string;
}[] = [
  {
    mistake: "a role from one place, and the place of another role",
    may: (held, action, row) => {
      const live = held.filter(({ until }) => (until ?? Infinity) > Date.now());

      return (
        live.some(({ role }) => isAllowed(role, action)) &&
        live.some(({ on }) => isHere(on, row))
      );
    },
    attack: [
      "guest of this ticket and owner of another ticket could delete k1",
      "guest of the team and owner of another team could delete k1",
    ],
    attackList: [
      "guest of this ticket and owner of another ticket sees k1",
      "guest of the team and owner of another team sees k1",
    ],
    stress: "1. bob becomes guest of this ticket and owner of another ticket",
  },
  {
    mistake: "a place without its type",
    may: (held, action, row) =>
      held.some(
        ({ role, on, until }) =>
          (until ?? Infinity) > Date.now() &&
          isAllowed(role, action) &&
          (on === "everywhere" || on.id === row.id || on.id === row.team),
      ),
    attack: [
      "guest of a team with the id of this ticket could read k1",
      "owner of a team with the id of this ticket could read k1",
      "owner of a team with the id of this ticket could delete k1",
    ],
    attackList: ["owner of a team with the id of this ticket sees k1"],
    stress: "1. bob becomes owner of a team with the id of this ticket",
  },
];

const isAllowed = (role: Held["role"], action: string) =>
  role === "owner" || (role === "guest" && action === "read");

const isHere = (on: Held["on"], { id, team }: Ticket) =>
  on === "everywhere" || on.id === (on.type === "ticket" ? id : team);

test.each(HOMEMADE)(
  "$mistake is found",
  async ({ may, mistake: _, stress: line, ...found }) => {
    const simple = new Grant({
      resources: {
        ticket: resource<Ticket>()({
          can: ["read", "delete"],
          roles: { guest: ["read"], owner: "everything" },
          inside: { team: "team" },
        }),
      },
    });

    const all: { grant: typeof simple; type: "ticket"; rows: Ticket[] } = {
      grant: simple,
      type,
      rows: [mine],
    };

    const roles = new Map<string, HeldOf<typeof resources>[]>();

    expect({
      attack: await attack({
        ...all,
        ask: ({ person, action, row }) => may(person.loaded.held, action, row),
      }),
      attackList: await attackList({
        ...all,
        action: "delete",
        ask: ({ person }) => {
          if (may(person.loaded.held, "delete", mine)) {
            return [mine.id];
          }

          return [];
        },
      }),
    }).toEqual(found);

    expect(
      await stress({
        ...all,
        become: ({ who: name, person }) => {
          roles.set(name, person.loaded.held);
        },
        ask: ({ who: name, action, row }) =>
          may(roles.get(name) ?? [], action, row),
      }),
    ).toContain(line);
  },
);

test("an object that nobody can judge is a mistake in the test, and no proof", async () => {
  const broken: Partial<Ticket> = { ...mine };

  delete broken.isLocked;

  const wrong = { ...OK, rows: [broken], action: "delete", runs: 3 };

  const says =
    'nobody can say whether "a guest" may "ticket.delete" on k1: "isLocked" is not there, or it is of another type than the rules. Load the whole object into `rows`.';

  await expect(
    Reflect.apply(attack, undefined, [
      { ...wrong, actions: ["delete"], ask: () => false },
    ]),
  ).rejects.toThrow(says);

  await expect(
    Reflect.apply(attackList, undefined, [{ ...wrong, ask: () => [] }]),
  ).rejects.toThrow(says);

  await expect(
    Reflect.apply(attackFields, undefined, [{ ...wrong, ask: () => null }]),
  ).rejects.toThrow(says);

  await expect(
    Reflect.apply(stress, undefined, [
      { ...wrong, runs: 100, become: () => {}, ask: () => false },
    ]),
  ).rejects.toThrow('may "ticket.delete" on k1: "isLocked" is not there');

  // Here only somebody who may delete it depends on the lock.
  await expect(
    Reflect.apply(attack, undefined, [
      { ...wrong, rows: [{ ...mine, isLocked: 1 }], ask: () => false },
    ]),
  ).rejects.toThrow('"admin everywhere" may "ticket.delete" on k1');
});

test("a locked field that `rows` leave out is missed on the way out, too", async () => {
  const { note, ...short } = { ...mine, watchers: ["somebody"] };

  const problems: unknown = await Reflect.apply(attackFields, undefined, [
    {
      ...OK,
      action: "read",
      rows: [short],
      ask: ({ person, row }: { person: TestPerson; row: Ticket }) => {
        if (grant.with(person.loaded).ticket.read(row).status !== "yes") {
          return null;
        }

        return { ...row, note };
      },
    },
  ]);

  expect(problems).toEqual(
    expect.arrayContaining(["somebody without a role sees `note` of k1"]),
  );
  // They may see it, and the object of the test cannot say what it should be.
  expect(problems).not.toEqual(
    expect.arrayContaining([expect.stringContaining("agent everywhere")]),
  );
});

test("a field that neither the server nor `rows` have is missed by nobody", async () => {
  const { note: _, ...short } = { ...mine, watchers: ["somebody"] };

  const problems: unknown = await Reflect.apply(attackFields, undefined, [
    {
      ...OK,
      action: "read",
      rows: [short],
      ask: ({ person, row }: { person: TestPerson; row: Ticket }) => {
        if (grant.with(person.loaded).ticket.read(row).status !== "yes") {
          return null;
        }

        return row;
      },
    },
  ]);

  expect(problems).toEqual([]);
});

test("nobody and nothing is no proof", async () => {
  const nothing = ["nobody asked for anything, so this proves nothing"];

  expect(await attack({ ...OK, rows: [], ask: () => true })).toEqual(nothing);
  expect(
    await attackList({ ...OK, rows: [], action: "read", ask: () => [] }),
  ).toEqual(nothing);
  expect(
    await attackFields({ ...OK, rows: [], action: "read", ask: () => null }),
  ).toEqual(nothing);
});

test("a resource or an action that is not there is a mistake of yours", async () => {
  const wrong = { ...OK, type: "tikcet", action: "raed", ask: () => true };

  await expect(Reflect.apply(attack, undefined, [wrong])).rejects.toThrow(
    'there is no "tikcet" in `resources`, only "ticket".',
  );

  await expect(
    Reflect.apply(attack, undefined, [
      { ...wrong, type: "ticket", actions: ["raed"] },
    ]),
  ).rejects.toThrow('there is no action "ticket.raed".');

  await expect(
    Reflect.apply(attackFields, undefined, [
      {
        ...wrong,
        people: [{ name: "a guest", loaded: { who: null, held: [] } }],
      },
    ]),
  ).rejects.toThrow('there is no "tikcet" in `resources`.');
});
