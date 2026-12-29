import { Grant } from "@priemskiyyy/grant";
import { Hono } from "hono";
import type { Context } from "hono";
import { hc } from "hono/client";
import type { InferResponseType } from "hono/client";
import { hono } from "src/hono";
import { openTicket, resources } from "src/stories/desk.fixture";
import type { Person, Ticket } from "src/stories/desk.fixture";
import { expectTypeOf } from "vitest";

type Env = { Variables: { person: Person } };

const grant = new Grant({ resources });

const { needs, rights } = hono({
  grant,
  who: (context: Context<Env>) => context.get("person").id,
});

type Wide = Ticket & { joined: string };

const findTicket = (): Ticket => openTicket;
const findWide = async (): Promise<Wide | null> => null;
const findPerson = (): Person => ({ id: "ada", teams: [] });

const app = new Hono<Env>()
  .get("/tickets", rights, (context) => {
    const { ticket } = context.get("rights");

    return context.json(ticket.read.ever(), 200);
  })
  .get("/tickets/:id", needs("ticket.read", findWide), (context) => {
    // The route gets what `find` found, and not only what the rules look at.
    expectTypeOf(context.get("ticket")).toEqualTypeOf<Wide>();

    return context.json({ joined: context.get("ticket").joined }, 200);
  })
  .patch(
    "/tickets/:id",
    needs("ticket.edit", findTicket, {
      changes: async ({ req, get }) => ({
        team: req.query("team") ?? get("person").id,
      }),
    }),
    (context) => {
      expectTypeOf(context.get("changes")).toEqualTypeOf<{ team: string }>();

      return context.json({ done: true }, 200);
    },
  )
  .delete("/tickets/:id", needs("ticket.delete", findTicket), (context) =>
    context.json({ done: true }, 200),
  )
  .put(
    "/people/:id",
    needs("person.rename", findPerson, { as: "found" }),
    (context) => {
      expectTypeOf(context.get("found")).toEqualTypeOf<Person>();
      expectTypeOf(context.get("person")).toEqualTypeOf<Person>();

      return context.json({ done: true }, 200);
    },
  );

const client = hc<typeof app>("http://localhost");
const { ":id": one } = client.tickets;

type Forbidden<Route> = InferResponseType<Route, 403>;

/** The client knows every reason, and the names of the rules. */
export const verifyClient = () => {
  expectTypeOf<Forbidden<typeof one.$get>>().toEqualTypeOf<
    | { status: "forbidden"; because: "role" }
    | { status: "forbidden"; because: "row" }
  >();
  expectTypeOf<Forbidden<typeof one.$delete>>().toEqualTypeOf<
    | { status: "forbidden"; because: "role" }
    | { status: "forbidden"; because: "row" }
    | { status: "forbidden"; because: "never"; rule: "locked" }
  >();
  expectTypeOf<Forbidden<typeof one.$patch>>().toEqualTypeOf<
    | { status: "forbidden"; because: "role" }
    | { status: "forbidden"; because: "row" }
    | { status: "forbidden"; because: "field"; fields: (keyof Ticket)[] }
  >();
  expectTypeOf<
    InferResponseType<typeof client.tickets.$get, 503>
  >().toEqualTypeOf<{ status: "unavailable" }>();
  expectTypeOf<InferResponseType<typeof one.$get, 200>>().toEqualTypeOf<{
    joined: string;
  }>();
};

// @ts-expect-error there is no such action
needs("ticket.fly", findTicket);

// @ts-expect-error a ticket and no person
needs("person.read", findTicket, { as: "found" });

// @ts-expect-error your app keeps the person who asks under this name
needs("person.read", findPerson);

// @ts-expect-error your app keeps the person who asks under this name, and a guest has nobody there
needs("person.read", findPerson, { as: "person" });

// @ts-expect-error a route finds what somebody sent under this name
needs("ticket.edit", findTicket, { as: "changes" });

// @ts-expect-error a route finds the rights under this name
needs("ticket.read", findTicket, { as: "rights" });

const oneOfTwo: { as: "found" | "other" } = { as: "found" };
const perhaps: { as?: "found" } = {};
const anyName: { as: string } = { as: "found" };

// @ts-expect-error nobody knows under which of them it is
needs("ticket.read", findTicket, oneOfTwo);

// @ts-expect-error nobody knows whether it is there
needs("ticket.read", findTicket, perhaps);

// @ts-expect-error every variable would be a ticket
needs("ticket.read", findTicket, anyName);

export const readUnderOneOf = (
  oneOfTwoKinds: { as: "found" } | { as: "person" },
  perhapsSomething: { as: "found" } | object,
  manyNames: { as: `found${string}` },
  anyNameOrNothing: { as: string } | object,
  anyNameOrChanges: { as: string } | { changes: () => { note: string } },
) => {
  // @ts-expect-error nobody knows which of the two it is
  needs("ticket.read", findTicket, oneOfTwoKinds);

  // @ts-expect-error nobody knows whether there is a name
  needs("ticket.read", findTicket, perhapsSomething);

  // @ts-expect-error every name that begins with this one would be a ticket
  needs("ticket.read", findTicket, manyNames);

  // @ts-expect-error with a name every variable would be a ticket, and nobody knows whether there is one
  needs("ticket.read", findTicket, anyNameOrNothing);

  // @ts-expect-error nobody knows whether there is a name, and which one
  needs("ticket.edit", findTicket, anyNameOrChanges);
};

export const askForBoth = (action: "ticket.read" | "webhook.send") =>
  // @ts-expect-error nobody knows whether it is a ticket or a webhook
  needs(action, findTicket);

type Visit = {
  Variables: { person: Person } | { isGuest: true };
};

/** A guest and somebody with a session have not the same variables. */
const { needs: needsWithSession } = hono({
  grant,
  who: (_: Context<Visit>) => null,
});

// @ts-expect-error one of the two has it
needsWithSession("person.read", findPerson);

// @ts-expect-error half an object would be a mistake at the first request
needs("ticket.read", () => ({ id: "k1" }));

// @ts-expect-error a ticket has no colour
needs("ticket.edit", findTicket, { changes: () => ({ colour: "red" }) });

new Hono<Env>().get("/", rights, (context) => {
  // @ts-expect-error a list has no object, so nobody hands one on
  context.get("ticket");

  return context.text("ok");
});

// @ts-expect-error nobody asked, so there are no rights
new Hono<Env>().get("/", (context) => context.json(context.get("rights")));

// @ts-expect-error who asks is an id, and not the whole person
hono({ grant, who: (context: Context<Env>) => context.get("person") });

// There is no ticket yet, so a part of one is enough.
needs("ticket.create", () => ({ team: "t1" }));

/** Without an own `Env` nobody knows what the app keeps, and the names of the rules are free. */
const plain = hono({
  grant,
  who: (context: Context) => context.req.header("x-person") ?? null,
});

new Hono().patch(
  "/tickets/:id",
  plain.needs("ticket.edit", findTicket, {
    // As a schema with an optional field gives it.
    changes: async ({ req }): Promise<{ team?: string | undefined }> => ({
      team: req.query("team"),
    }),
  }),
  (context) => {
    expectTypeOf(context.get("ticket")).toEqualTypeOf<Ticket>();
    expectTypeOf(context.get("changes")).toEqualTypeOf<{
      team?: string | undefined;
    }>();

    return context.json({ done: true }, 200);
  },
);
