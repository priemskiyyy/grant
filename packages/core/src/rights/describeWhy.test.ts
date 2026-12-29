import { Grant } from "src/Grant";
import { describeWhy } from "src/rights/describeWhy";
import { question, resources } from "src/stories/inbox.fixture";
import { expect, test } from "vitest";

const NOW = Date.UTC(2027, 0, 1);

const rights = new Grant({ resources, now: () => NOW }).with({
  who: { id: "ada", teams: ["north"], refunds: 50 },
  held: [
    { role: "member", on: { type: "workspace", id: "acme" } },
    { role: "lead", on: { type: "channel", id: "sales" } },
    { role: "lead", on: "everywhere", until: NOW },
    { role: "ghost", on: "everywhere", until: Infinity },
    { role: { name: "Night", can: [] }, on: "everywhere", until: NOW + 1 },
  ],
});

test("every step of an answer, for whoever is asked why", () => {
  expect(describeWhy(rights.conversation.reply.why(question)))
    .toMatchInlineSnapshot(`
      [
        "yes, for ada",
        "member on workspace acme: yes",
        "  - assignee is me",
        "  + assignee is null, + team is my teams",
        "lead on channel sales: another place",
        "lead everywhere, until 2027-01-01T00:00:00.000Z: ended",
        "ghost everywhere: not known",
        "Night everywhere, until 2027-01-01T00:00:00.001Z: not this action",
        "never done: lets it pass",
        "  - state is "done"",
        "never deleted: lets it pass",
        "  - deleted is not null",
      ]
    `);
  expect(
    describeWhy(
      rights.conversation.reply.why({
        ...question,
        assignee: "bob",
        state: "done",
      }),
    ),
  ).toMatchInlineSnapshot(`
    [
      "no, row, for ada",
      "member on workspace acme: not this row",
      "  - assignee is me",
      "  - assignee is null, + team is my teams",
      "lead on channel sales: another place",
      "lead everywhere, until 2027-01-01T00:00:00.000Z: ended",
      "ghost everywhere: not known",
      "Night everywhere, until 2027-01-01T00:00:00.001Z: not this action",
      "never done: forbids",
      "  + state is "done"",
      "never deleted: lets it pass",
      "  - deleted is not null",
    ]
  `);
});

test("an object that does not say enough", () => {
  const { state, team, ...rest } = question;

  const why: unknown = Reflect.apply(rights.conversation.reply.why, undefined, [
    rest,
  ]);

  expect([state, team]).toEqual(["open", "north"]);
  expect(why).toMatchInlineSnapshot(`
    {
      "decision": {
        "because": "fields",
        "fields": [
          "team",
          "state",
        ],
        "status": "unknown",
      },
      "nevers": [
        {
          "checks": [
            {
              "field": "state",
              "holds": "unclear",
              "rule": "state is "done"",
            },
          ],
          "rule": "done",
          "says": "unclear",
        },
        {
          "checks": [
            {
              "field": "deleted",
              "holds": "no",
              "rule": "deleted is not null",
            },
          ],
          "rule": "deleted",
          "says": "lets it pass",
        },
      ],
      "roles": [
        {
          "on": {
            "id": "acme",
            "type": "workspace",
          },
          "role": "member",
          "says": "unclear",
          "ways": [
            [
              {
                "field": "assignee",
                "holds": "no",
                "rule": "assignee is me",
              },
            ],
            [
              {
                "field": "assignee",
                "holds": "yes",
                "rule": "assignee is null",
              },
              {
                "field": "team",
                "holds": "unclear",
                "rule": "team is my teams",
              },
            ],
          ],
        },
        {
          "on": {
            "id": "sales",
            "type": "channel",
          },
          "role": "lead",
          "says": "another place",
          "ways": [],
        },
        {
          "on": "everywhere",
          "role": "lead",
          "says": "ended",
          "until": 1798761600000,
          "ways": [],
        },
        {
          "on": "everywhere",
          "role": "ghost",
          "says": "not known",
          "until": Infinity,
          "ways": [],
        },
        {
          "on": "everywhere",
          "role": "Night",
          "says": "not this action",
          "until": 1798761600001,
          "ways": [],
        },
      ],
      "who": "ada",
    }
  `);
});

test("while nobody knows, and for a guest", () => {
  const grant = new Grant({ resources });

  expect(describeWhy(grant.blank().conversation.reply.why(question)))
    .toMatchInlineSnapshot(`
    [
      "unknown rights, for nobody",
    ]
  `);
  expect(
    describeWhy(
      grant
        .with({ who: null, held: [] })
        .conversation.read.why(question, { fields: ["note"] }),
    ),
  ).toMatchInlineSnapshot(`
    [
      "no, role, for nobody",
    ]
  `);
});
