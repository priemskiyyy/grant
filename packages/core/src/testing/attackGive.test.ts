import { Grant } from "src/Grant";
import { every } from "src/rights/every";
import { resource } from "src/rules/resource";
import { attackGive } from "src/testing/attackGive";
import { plant } from "src/testing/plant";
import type { TestPerson } from "src/types/TestPerson";
import { expect, test } from "vitest";

type Team = { id: string; org: string };
type Note = { id: string; team: string };

const resources = {
  team: resource<Team>()({
    can: ["read", "invite"],
    roles: { lead: "everything", helper: ["read", "invite"], agent: ["read"] },
    inside: { org: "org" },
  }),
  note: resource<Note>()({
    can: ["read", "edit"],
    roles: { lead: "everything", agent: ["read"], anyone: { read: "always" } },
    inside: { team: "team" },
  }),
};

const grant = new Grant({ resources });
const team: Team = { id: "t1", org: "o1" };
const NEXT_YEAR = Date.UTC(2099, 0);

type Attempt = {
  person: TestPerson<typeof resources>;
  role: TestPerson<typeof resources>["loaded"]["held"][number]["role"];
  row: Team;
  until: number | null;
};

/** What a server says that asks both questions. */
const isYes = ({ person, role, row, until }: Attempt) => {
  const { invite, give } = grant.with(person.loaded).team;

  const answer = every(
    invite(row),
    give(role, row, { ...(until !== null && { until }) }),
  );

  return answer.status === "yes";
};

const nameRole = ({ role }: Attempt) => {
  if (typeof role === "string") {
    return role;
  }

  return role.name;
};

test("a server that asks both questions is right about everybody", async () => {
  const asked = new Set<string>();
  const given = new Set<string>();

  const problems = await attackGive({
    grant,
    type: "team",
    action: "invite",
    rows: [team, { id: "t2", org: "o1" }],
    untils: [null, NEXT_YEAR],
    custom: [{ name: "night", can: ["note.read"] }],
    ask: (attempt) => {
      const isGiven = isYes(attempt);

      asked.add(nameRole(attempt));

      if (isGiven) {
        given.add(nameRole(attempt));
      }

      return isGiven;
    },
  });

  expect(problems).toEqual([]);
  expect([...asked]).toEqual(["lead", "helper", "agent", "night"]);
  expect([...given].sort()).toEqual(["agent", "helper", "lead", "night"]);
});

test.each<[string, (attempt: Attempt) => boolean, string[]]>([
  [
    "gives whatever somebody asks for",
    ({ person, row }) =>
      grant.with(person.loaded).team.invite(row).status === "yes",
    ["helper everywhere could give lead on t1"],
  ],
  [
    "forgets who may invite at all",
    ({ person, role, row }) =>
      grant.with(person.loaded).team.give(role, row).status === "yes",
    ["agent everywhere could give agent on t1"],
  ],
  [
    "forgets that a role ends",
    ({ person: { loaded }, ...attempt }) =>
      isYes({
        ...attempt,
        person: {
          name: "",
          loaded: {
            ...loaded,
            held: loaded.held.map(({ role, on }) => ({ role, on })),
          },
        },
      }),
    ["lead everywhere until 2100-01-01T00:00:00.000Z could give lead on t1"],
  ],
  [
    "forgets in which team somebody has what they give",
    ({ person: { loaded }, role, row }) => {
      const anywhere = grant.with({
        ...loaded,
        held: loaded.held.map((held) => ({ ...held, on: "everywhere" })),
      });

      const answer = every(
        grant.with(loaded).team.invite(row),
        anywhere.team.give(role, row),
      );

      return answer.status === "yes";
    },
    [
      "helper of this team and lead and agent of another team could give lead on t1",
    ],
  ],
  [
    "gives nothing to anybody",
    () => false,
    ["lead everywhere could not give lead on t1"],
  ],
])("a server that %s", async (_, ask, lines) => {
  const problems = await attackGive({
    grant,
    type: "team",
    action: "invite",
    rows: [team],
    ask,
  });

  expect(problems).toEqual(expect.arrayContaining(lines));
});

test("with one role in the whole app, nobody has another one in another place", async () => {
  const one = new Grant({
    resources: {
      team: resource<{ id: string }>()({
        can: ["invite"],
        roles: { owner: "everything" },
      }),
    },
  });

  const names = new Set<string>();

  const problems = await attackGive({
    grant: one,
    type: "team",
    action: "invite",
    rows: [{ id: "t1" }],
    ask: ({ person, role, row }) => {
      const { invite, give } = one.with(person.loaded).team;

      names.add(person.name);

      return every(invite(row), give(role, row)).status === "yes";
    },
  });

  expect(problems).toEqual([]);
  expect([...names]).toEqual([
    "a guest",
    "somebody without a role",
    "owner everywhere",
    "owner everywhere until 2100-01-01T00:00:00.000Z",
    "owner of this team",
    "owner of this team until 2100-01-01T00:00:00.000Z",
    "owner of another team",
    "owner of another team until 2100-01-01T00:00:00.000Z",
    "owner until yesterday",
  ]);
});

test("a server that forgets the end of a role as soon as the new one has one", async () => {
  const problems = await attackGive({
    grant,
    type: "team",
    action: "invite",
    rows: [team],
    roles: ["agent"],
    untils: [null, NEXT_YEAR, NEXT_YEAR + 1000],
    ask: ({ until, ...attempt }) => {
      if (until === null) {
        return isYes({ ...attempt, until });
      }

      return isYes({ ...attempt, until: 0 });
    },
  });

  expect(problems).toContain(
    "lead everywhere until 2098-12-31T23:59:00.000Z could give agent on t1 until 2099-01-01T00:00:00.000Z",
  );
});

test("the end is in the line when the route takes one", async () => {
  expect(
    await attackGive({
      grant,
      type: "team",
      action: "invite",
      rows: [team],
      untils: [NEXT_YEAR],
      people: [
        {
          name: "somebody for a week",
          loaded: {
            who: { id: "ada" },
            held: [{ role: "lead", on: "everywhere", until: NEXT_YEAR - 1 }],
          },
        },
      ],
      ask: ({ role }) => role === "agent",
    }),
  ).toEqual([
    "somebody for a week could give agent on t1 until 2099-01-01T00:00:00.000Z",
  ]);
});

test("only the roles that the route takes are given", async () => {
  const asked = new Set<string>();

  await attackGive({
    grant,
    type: "team",
    action: "invite",
    rows: [team],
    roles: ["agent"],
    custom: [{ name: "night", can: ["note.read"] }],
    ask: (attempt) => {
      asked.add(nameRole(attempt));

      return isYes(attempt);
    },
  });

  expect([...asked]).toEqual(["agent"]);
});

test("a role of a customer has its name in the line", async () => {
  expect(
    await attackGive({
      grant,
      type: "team",
      action: "invite",
      rows: [team],
      roles: [{ name: "night", can: ["note.edit"] }],
      people: [{ name: "a guest", loaded: { who: null, held: [] } }],
      ask: () => true,
    }),
  ).toEqual(["a guest could give night on t1"]);
});

test("the people and the objects of a test have to be there", async () => {
  expect(
    await attackGive({
      grant,
      type: "team",
      action: "invite",
      rows: [],
      ask: () => false,
    }),
  ).toEqual(["nobody asked for anything, so this proves nothing"]);

  // What a `select` with too few columns gives.
  const half: Team = { ...team };

  Reflect.deleteProperty(half, "org");

  await expect(
    attackGive({
      grant,
      type: "team",
      action: "read",
      rows: [half],
      ask: () => true,
    }),
  ).rejects.toThrow('"org" is not there');
});

test("a mistake in the rules shows, too", async () => {
  const missed = await plant({
    resources,
    type: "team",
    actions: ["invite"],
    check: (planted) =>
      attackGive({
        grant: planted,
        type: "team",
        action: "invite",
        rows: [team],
        ask: isYes,
      }),
  });

  expect(missed).toEqual([]);
});
