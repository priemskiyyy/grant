import type { TestPerson } from "@priemskiyyy/grant/testing";
import {
  attack,
  attackFields,
  attackList,
  createPeople,
} from "@priemskiyyy/grant/testing";
import { Schema } from "effect";
import { createEffectServer } from "src/stories/createEffectServer.fixture";
import { createGrant } from "src/stories/createGrant.fixture";
import { createHonoServer } from "src/stories/createHonoServer.fixture";
import { createRequest } from "src/stories/createRequest.fixture";
import { createSlowBody } from "src/stories/createSlowBody.fixture";
import { openTicket, resources, tickets } from "src/stories/desk.fixture";
import type { Person, Ticket } from "src/stories/desk.fixture";
import { expect, onTestFinished, test } from "vitest";

type Somebody = TestPerson<typeof resources>;

const SOMEBODY: Person = { id: "somebody", teams: ["t1"] };

const MOVES = [
  { state: "open" },
  { team: "t2" },
  { note: "x" },
  { isLocked: true },
  { note: "x", team: "t1" },
] satisfies Partial<Ticket>[];

const start = () => {
  const { grant, people } = createGrant();
  const { answer: answerEffect, dispose } = createEffectServer(grant);
  const { answer: answerHono } = createHonoServer(grant);

  onTestFinished(dispose);

  /** The database knows this person from now on. */
  const enter = ({ loaded }: Somebody) => {
    const { who } = loaded;

    if (who === null) {
      return null;
    }

    people.set(who.id, loaded);

    return who.id;
  };

  return { grant, enter, answerEffect, answerHono };
};

/** The word of Hono for each error of Effect. */
const WORDS: { [tag: string]: object } = {
  Hidden: { status: "notFound" },
  NoRole: { status: "forbidden", because: "role" },
  NotThisRow: { status: "forbidden", because: "row" },
  Never: { status: "forbidden", because: "never" },
  FieldLocked: { status: "forbidden", because: "field" },
  RightsUnavailable: { status: "unavailable" },
};

const Refused = Schema.Struct({
  _tag: Schema.String,
  rule: Schema.optionalKey(Schema.String),
  fields: Schema.optionalKey(Schema.Array(Schema.String)),
});

const readEffect = async (response: Response) => {
  const body: unknown = await response.json();

  if (response.ok) {
    return { status: response.status, body };
  }

  const { _tag, ...rest } = Schema.decodeUnknownSync(Refused)(body);

  return { status: response.status, body: { ...WORDS[_tag], ...rest } };
};

const readHono = async (response: Response) => {
  const body: unknown = await response.json();

  return { status: response.status, body };
};

const ACTIONS: Parameters<typeof createRequest>[0]["action"][] = [
  "create",
  "read",
  "reply",
  "edit",
  "delete",
  "list",
];

const listChanges = (action: string) => {
  if (action !== "edit") {
    return [null];
  }

  return [null, ...MOVES];
};

test("law 7: Hono and Effect say the same to everybody that attack sends", async () => {
  const { grant, enter, answerEffect, answerHono } = start();
  const missing: Ticket = { ...openTicket, id: "nothing" };
  const reached = new Set<number>();

  const compare = async (attempt: Parameters<typeof createRequest>[0]) => {
    const ours = await readHono(await answerHono(createRequest(attempt)));
    const theirs = await readEffect(await answerEffect(createRequest(attempt)));

    expect(theirs).toEqual(ours);
    reached.add(ours.status);
  };

  const attempts = [...tickets, missing].flatMap((row) =>
    createPeople({ grant, type: "ticket", row, who: SOMEBODY }).flatMap(
      (person) =>
        ACTIONS.flatMap((action) =>
          listChanges(action).map((changes) => ({
            person,
            action,
            row,
            changes,
          })),
        ),
    ),
  );

  for (const { person, ...attempt } of attempts) {
    await compare({ ...attempt, who: enter(person) });
  }

  for (const action of ACTIONS) {
    await compare({ action, who: "nobody", row: openTicket });
  }

  expect([...reached].sort()).toEqual([200, 403, 404, 503]);
});

test("nobody keeps a role by sending slowly, on both servers", async () => {
  const { enter, answerEffect, answerHono } = start();
  const who = { id: "ada", teams: [] };

  const admin: Somebody = {
    name: "admin",
    loaded: { who, held: [{ role: "admin", on: "everywhere" }] },
  };

  for (const answer of [answerEffect, answerHono]) {
    const send = async (change: () => void) => {
      const { init, isRead, finish } = createSlowBody({ note: "x" });

      enter(admin);

      const response = answer(
        new Request(`http://desk.test/tickets/${openTicket.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json", "x-session": "ada" },
          ...init,
        }),
      );

      // What the server can do without a body is done by then.
      await isRead;
      change();
      await finish();

      return (await response).status;
    };

    expect(await send(() => {})).toBe(200);
    expect(
      await send(() => enter({ name: "", loaded: { who, held: [] } })),
    ).toBe(404);
  }
});

test("everybody may do what the rules say on the server of Effect", async () => {
  const { grant, enter, answerEffect } = start();

  const base: {
    grant: typeof grant;
    type: "ticket";
    rows: Ticket[];
    who: Person;
  } = { grant, type: "ticket", rows: tickets, who: SOMEBODY };

  const done = await attack({
    ...base,
    moves: { edit: MOVES },
    ask: async ({ person, action, row, changes }) => {
      const who = enter(person);

      const { ok } = await answerEffect(
        createRequest({ action, who, row, changes }),
      );

      return ok;
    },
  });

  const seen = await attackFields({
    ...base,
    action: "read",
    ask: async ({ person, row }) => {
      const who = enter(person);

      const response = await answerEffect(
        createRequest({ action: "read", who, row }),
      );

      const body: unknown = await response.json();

      if (!response.ok || typeof body !== "object") {
        return null;
      }

      return body;
    },
  });

  const listed = await attackList({
    ...base,
    action: "read",
    ask: async ({ person }) => {
      const who = enter(person);

      const response = await answerEffect(
        createRequest({ action: "list", who, row: openTicket }),
      );

      const text = await response.text();

      return text.match(/k\d/g) ?? [];
    },
  });

  expect([...done, ...seen, ...listed]).toEqual([]);
});
