import type { Grant } from "@priemskiyyy/grant";
import { hono } from "@priemskiyyy/grant-hono";
import { Hono } from "hono";
import type { Context } from "hono";
import { tickets } from "src/stories/desk.fixture";
import type { resources, Ticket } from "src/stories/desk.fixture";

type Env = { Variables: { session: string | null } };

const findTicket = (context: Context<Env>) =>
  tickets.find(({ id }) => id === context.req.param("id"));

const readBody = async (context: Context<Env>): Promise<Partial<Ticket>> =>
  context.req.json();

/** The same help desk with Hono, to compare. */
export const createHonoServer = (grant: Grant<typeof resources>) => {
  const { needs, rights } = hono({
    grant,
    who: (context: Context<Env>) => context.get("session"),
  });

  const app = new Hono<Env>()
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
    .post("/tickets", needs("ticket.create", readBody), (context) =>
      context.json(context.get("ticket")),
    )
    .get("/tickets/:id", needs("ticket.read", findTicket), (context) =>
      context.json(context.get("rights").ticket.pick(context.get("ticket"))),
    )
    .post("/tickets/:id/reply", needs("ticket.reply", findTicket), (context) =>
      context.json(context.get("ticket")),
    )
    .patch(
      "/tickets/:id",
      needs("ticket.edit", findTicket, { changes: readBody }),
      (context) =>
        context.json({ ...context.get("ticket"), ...context.get("changes") }),
    )
    .delete("/tickets/:id", needs("ticket.delete", findTicket), (context) =>
      context.json(context.get("ticket")),
    );

  const ask = async (
    session: string | null,
    method: string,
    path: string,
    body?: object,
  ) => {
    const response = await app.request(path, {
      method,
      headers: session === null ? {} : { "x-session": session },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });

    const answer: unknown = await response.json();

    return { status: response.status, body: answer };
  };

  return { ask };
};
