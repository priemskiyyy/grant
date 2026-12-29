import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { os, type } from "@orpc/server";
import type { RouterClient } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { ResponseHeadersPlugin } from "@orpc/server/plugins";
import type { ResponseHeadersPluginContext } from "@orpc/server/plugins";
import { Grant } from "@priemskiyyy/grant";
import type { Loaded } from "@priemskiyyy/grant";
import { orpc } from "src/orpc";
import { refusals } from "src/refusals";
import { resources, tickets } from "src/stories/desk.fixture";
import type { Ticket } from "src/stories/desk.fixture";

export type Context = { session: string | null } & ResponseHeadersPluginContext;

const findTicket = (id: string) => tickets.find((ticket) => ticket.id === id);

/** A help desk on oRPC. `people` are the ones whose roles the database knows, and for everybody else it is down. */
export const createServer = () => {
  const people = new Map<string, Loaded<typeof resources>>();
  const answers: Response[] = [];
  let loads = 0;

  const grant = new Grant({
    resources,
    adapter: {
      load: async ({ who }) => {
        loads += 1;

        const loaded = people.get(who);

        if (loaded === undefined) {
          throw new Error("The database is down");
        }

        return { revision: 1, ...loaded };
      },
    },
  });

  const { needs, rights } = orpc({
    grant,
    who: (context: Context) => context.session,
  });

  const base = os.$context<Context>().errors(refusals<typeof resources>());
  const one = base.input(type<{ id: string }>());

  const router = {
    list: base
      .use(rights)
      .handler(({ context }) =>
        tickets.filter(
          (ticket) => context.rights.ticket.read(ticket).status === "yes",
        ),
      ),
    create: base
      .input(type<Partial<Ticket>>())
      .use(needs("ticket.create", ({ input }) => input))
      .handler(({ context }) => context.ticket),
    read: one
      .route({ method: "GET" })
      .use(needs("ticket.read", ({ input }) => findTicket(input.id)))
      .handler(({ context }) => context.rights.ticket.pick(context.ticket)),
    reply: one
      .use(needs("ticket.reply", ({ input }) => findTicket(input.id)))
      .handler(({ context }) => context.ticket),
    edit: base
      .input(type<{ id: string; changes: Partial<Ticket> }>())
      .use(
        needs("ticket.edit", ({ input }) => findTicket(input.id), {
          changes: ({ input }) => input.changes,
        }),
      )
      .handler(({ context }) => ({ ...context.ticket, ...context.changes })),
    delete: one
      .use(needs("ticket.read", ({ input }) => findTicket(input.id)))
      .use(needs("ticket.delete", ({ input }) => findTicket(input.id)))
      .handler(({ context }) => context.ticket),
    send: base
      .use(needs("webhook.send", () => ({ id: "w1" })))
      .handler(({ context }) => context.webhook),
  };

  const handler = new RPCHandler(router, {
    plugins: [new ResponseHeadersPlugin()],
  });

  /** The same procedures in the browser of somebody, over HTTP. */
  const createClient = (session: string | null): RouterClient<typeof router> =>
    createORPCClient(
      new RPCLink({
        url: "http://desk.test",
        method: (_, [name]) => {
          if (name === "read") {
            return "GET";
          }

          return "POST";
        },
        fetch: async (request) => {
          const { response } = await handler.handle(request, {
            context: { session },
          });

          if (response === undefined) {
            throw new Error("There is no such procedure.");
          }

          answers.push(response.clone());

          return response;
        },
      }),
    );

  return {
    router,
    grant,
    needs,
    rights,
    people,
    answers,
    createClient,
    countLoads: () => loads,
  };
};
