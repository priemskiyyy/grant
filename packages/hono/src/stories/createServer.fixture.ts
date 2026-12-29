import { Grant } from "@priemskiyyy/grant";
import type { Loaded } from "@priemskiyyy/grant";
import { Hono } from "hono";
import type { Context } from "hono";
import { hono } from "src/hono";
import { resources, tickets } from "src/stories/desk.fixture";
import type { Ticket } from "src/stories/desk.fixture";

export type Env = { Variables: { session: string | null } };

const findTicket = (context: Context<Env>) =>
  tickets.find(({ id }) => id === context.req.param("id"));

const readTicket = async (context: Context<Env>): Promise<Partial<Ticket>> =>
  context.req.json();

/** A help desk on Hono. `people` are the ones whose roles the database knows, and for everybody else it is down. */
export const createServer = () => {
  const people = new Map<string, Loaded<typeof resources>>();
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

  const { needs, rights } = hono({
    grant,
    who: (context: Context<Env>) => context.get("session"),
  });

  const app = new Hono<Env>()
    .onError((error, context) => context.text(error.message, 500))
    .use(async (context, next) => {
      context.set("session", context.req.header("x-session") ?? null);
      await next();
    })
    .get("/tickets", rights, (context) => {
      const { ticket } = context.get("rights");

      return context.json(
        tickets.filter((one) => ticket.read(one).status === "yes"),
      );
    })
    .post("/tickets", needs("ticket.create", readTicket), (context) =>
      context.json({ created: context.get("ticket") }),
    )
    .get("/tickets/:id", needs("ticket.read", findTicket), (context) =>
      context.json(context.get("rights").ticket.pick(context.get("ticket"))),
    )
    .post("/tickets/:id/reply", needs("ticket.reply", findTicket), (context) =>
      context.json({ done: context.get("ticket").id }),
    )
    .patch(
      "/tickets/:id",
      needs("ticket.edit", findTicket, { changes: readTicket }),
      (context) =>
        context.json({ ...context.get("ticket"), ...context.get("changes") }),
    )
    .delete(
      "/tickets/:id",
      needs("ticket.read", findTicket),
      needs("ticket.delete", findTicket),
      (context) => context.json({ done: context.get("ticket").id }),
    );

  return { app, grant, needs, rights, people, countLoads: () => loads };
};
