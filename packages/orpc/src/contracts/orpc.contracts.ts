import { isDefinedError, safe } from "@orpc/client";
import { oc } from "@orpc/contract";
import type { ContractRouterClient } from "@orpc/contract";
import { implement, os, type } from "@orpc/server";
import { Grant } from "@priemskiyyy/grant";
import { orpc } from "src/orpc";
import { refusals } from "src/refusals";
import { openTicket, resources } from "src/stories/desk.fixture";
import type { Person, Ticket } from "src/stories/desk.fixture";
import { expectTypeOf } from "vitest";

type Context = { person: Person };

const grant = new Grant({ resources });

const { needs, rights } = orpc({
  grant,
  who: ({ person }: Context) => person.id,
});

type Wide = Ticket & { joined: string };

const findWide = async (_: string): Promise<Wide | null> => null;
const findPerson = (): Person => ({ id: "ada", teams: [] });

const byId = os
  .$context<Context>()
  .use(({ next }) => next({ context: { db: { findWide } } }))
  .input(type<{ id: string; team?: string }>());

/** `find` and `changes` know the input of the schema, and what an earlier middleware put into the context. */
export const router = {
  list: os
    .$context<Context>()
    .use(rights)
    .handler(({ context }) => context.rights.ticket.read.ever()),
  read: byId
    .use(
      needs("ticket.read", ({ input, context }) =>
        context.db.findWide(input.id),
      ),
    )
    .handler(({ context }) => {
      // The procedure gets what `find` found, and not only what the rules look at.
      expectTypeOf(context.ticket).toEqualTypeOf<Wide>();

      return context.ticket.joined;
    }),
  edit: byId
    .use(
      needs("ticket.edit", () => openTicket, {
        changes: async ({ input, context }) => ({
          team: input.team ?? context.person.id,
        }),
      }),
    )
    .handler(({ context }) => {
      expectTypeOf(context.changes).toEqualTypeOf<{ team: string }>();

      return context.ticket.id;
    }),
  rename: byId
    .use(needs("person.rename", findPerson, { as: "found" }))
    .handler(({ context }) => {
      expectTypeOf(context.found).toEqualTypeOf<Person>();
      expectTypeOf(context.person).toEqualTypeOf<Person>();

      return context.found.id;
    }),
};

/** A contract needs nothing but the type of the rules. */
export const contract = {
  read: oc
    .errors(refusals<typeof resources, "ticket.read">())
    .input(type<{ id: string }>())
    .output(type<Ticket>()),
  delete: oc
    .errors(refusals<typeof resources, "ticket.delete">())
    .input(type<{ id: string }>()),
};

export const implemented = implement(contract)
  .$context<Context>()
  .read.use(needs("ticket.read", ({ input }) => ({ ...openTicket, ...input })))
  .handler(({ context }) => context.ticket);

/** The client knows every reason, and the names of the rules. */
export const verifyClient = async (
  client: ContractRouterClient<typeof contract>,
) => {
  const { error } = await safe(client.delete({ id: "k1" }));

  if (isDefinedError(error) && error.code === "FORBIDDEN") {
    expectTypeOf(error.data).toEqualTypeOf<
      | { status: "forbidden"; because: "role" }
      | { status: "forbidden"; because: "row" }
      | { status: "forbidden"; because: "never"; rule: "locked" }
      | { status: "forbidden"; because: "field"; fields: (keyof Ticket)[] }
    >();
  }

  if (isDefinedError(error) && error.code === "NOT_FOUND") {
    expectTypeOf(error.data).toEqualTypeOf<{ status: "notFound" }>();
  }
};

// @ts-expect-error there is no such action
needs("ticket.fly", () => openTicket);

// @ts-expect-error there is no such action
refusals<typeof resources, "ticket.fly">();

// @ts-expect-error a ticket and no person
needs("person.read", () => openTicket, { as: "found" });

// @ts-expect-error your app keeps the person who asks under this name
needs("person.read", findPerson);

// @ts-expect-error half an object would be a mistake at the first call
needs("ticket.read", () => ({ id: "k1" }));

// @ts-expect-error a ticket has no colour
needs("ticket.edit", () => openTicket, { changes: () => ({ colour: "red" }) });

const bare = os.$context<Context>();

// @ts-expect-error before `.input` nobody has checked what they sent
bare.use(needs("ticket.read", ({ input }) => findWide(input.id)));

bare
  .use(rights)
  // @ts-expect-error a list has no object, so nobody hands one on
  .handler(({ context }) => context.ticket);

// @ts-expect-error nobody asked, so there are no rights
bare.handler(({ context }) => context.rights);

// @ts-expect-error nobody knows who asks
os.use(rights);

// @ts-expect-error who asks is an id, and not the whole person
orpc({ grant, who: ({ person }: Context) => person });

// There is no ticket yet, so a part of one is enough.
needs("ticket.create", () => ({ team: "t1" }));

// @ts-expect-error your app keeps the person who asks under this name, and a guest has nobody there
needs("person.read", findPerson, { as: "person" });

// @ts-expect-error a procedure finds what somebody sent under this name
needs("ticket.edit", () => openTicket, { as: "changes" });

// @ts-expect-error a procedure finds the rights under this name
needs("ticket.read", () => openTicket, { as: "rights" });

const oneOfTwo: { as: "found" | "other" } = { as: "found" };
const perhaps: { as?: "found" } = {};
const anyName: { as: string } = { as: "found" };

// @ts-expect-error nobody knows under which of them it is
needs("ticket.read", () => openTicket, oneOfTwo);

// @ts-expect-error nobody knows whether it is there
needs("ticket.read", () => openTicket, perhaps);

// @ts-expect-error every name in the context would be a ticket
needs("ticket.read", () => openTicket, anyName);

export const readUnderOneOf = (
  oneOfTwoKinds: { as: "found" } | { as: "person" },
  perhapsSomething: { as: "found" } | object,
  manyNames: { as: `found${string}` },
  anyNameOrNothing: { as: string } | object,
  anyNameOrChanges: { as: string } | { changes: () => { note: string } },
) => {
  // @ts-expect-error nobody knows which of the two it is
  needs("ticket.read", () => openTicket, oneOfTwoKinds);

  // @ts-expect-error nobody knows whether there is a name
  needs("ticket.read", () => openTicket, perhapsSomething);

  // @ts-expect-error every name that begins with this one would be a ticket
  needs("ticket.read", () => openTicket, manyNames);

  // @ts-expect-error with a name every variable would be a ticket, and nobody knows whether there is one
  needs("ticket.read", () => openTicket, anyNameOrNothing);

  // @ts-expect-error nobody knows whether there is a name, and which one
  needs("ticket.edit", () => openTicket, anyNameOrChanges);
};

export const askForBoth = (action: "ticket.read" | "webhook.send") =>
  // @ts-expect-error nobody knows whether it is a ticket or a webhook
  needs(action, () => openTicket);

/** A guest and somebody with a session have not the same context. */
const { needs: needsWithSession } = orpc({
  grant,
  who: (context: { person: Person } | { isGuest: true }) => {
    if ("person" in context) {
      return context.person.id;
    }

    return null;
  },
});

// @ts-expect-error one of the two has it
needsWithSession("person.read", findPerson);

/** When nobody said what is in the context, nobody knows which names are in use, and the names of the rules are free. */
export const undeclared = orpc({
  grant,
  who: ({ person }: { [name: string]: string | undefined }) => person ?? null,
}).needs("person.read", findPerson);
