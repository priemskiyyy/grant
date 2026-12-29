import { randomUUID } from "node:crypto";
import { every } from "@priemskiyyy/grant";
import { drizzle } from "@priemskiyyy/grant-drizzle";
import { hono } from "@priemskiyyy/grant-hono";
import { and, asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { setCookie } from "hono/cookie";
import { validator } from "hono/validator";
import { streamSSE } from "hono/streaming";
import { changeRoles } from "src/server/changeRoles";
import { db } from "src/server/db";
import { findFolder, findTeam, findTicket } from "src/server/find";
import { grant } from "src/server/grant";
import { loadRights } from "src/server/loadRights";
import { news } from "src/server/news";
import {
  FolderChanges,
  Membership,
  NewTicket,
  TicketChanges,
} from "src/server/schemas";
import { getPerson } from "src/server/session";
import { folders, people, roles, tickets } from "src/server/tables";
import { z } from "zod";
import type { Role } from "src/types/Role";

const { needs, rights } = hono({ grant, who: getPerson });

const changeTicket = needs("ticket.edit", findTicket, {
  changes: async ({ req }) => TicketChanges.parse(await req.json()),
});

/** A new ticket belongs to whoever sends it, whatever they send. */
const readNewTicket = async (context: Parameters<typeof getPerson>[0]) => ({
  ...NewTicket.parse(await context.req.json()),
  author: getPerson(context) ?? "",
});

/** The roles of somebody in one team, and nothing that they have elsewhere. */
const isIn = (person: string | typeof people.id, team: string) =>
  and(eq(roles.person, person), eq(roles.place, { type: "team", id: team }));

export const app = new Hono()
  .basePath("/api")

  // Not a real way to sign in: you are who you say you are.
  .post("/session/:person", (context) => {
    setCookie(context, "person", context.req.param("person"), {
      httpOnly: true,
      sameSite: "Strict",
    });

    return context.json({ status: "ok" });
  })

  .get("/session", (context) => context.json({ person: getPerson(context) }))

  // The person comes from the session and never from the address.
  .get("/rights", async (context) => {
    const person = getPerson(context);

    if (person === null) {
      return context.json({ status: "signedOut" }, 401);
    }

    return context.json(await loadRights(person));
  })
  .get("/rights/events", (context) => {
    const person = getPerson(context);

    if (person === null) {
      return context.json({ status: "signedOut" }, 401);
    }

    return streamSSE(context, async (stream) => {
      const stop = news.listen(`rights:${person}`, () => {
        // It says that something changed, and not what.
        stream.writeSSE({ data: "changed" }).catch(() => stream.abort());
      });

      // An iPhone says that it is connected only after the first byte. Without this it misses what changed while it was away.
      await stream.write(": connected\n\n");

      await new Promise<void>((resolve) => {
        stream.onAbort(resolve);
      });

      stop();
    });
  })

  .get("/tickets", rights, async (context) => {
    const { ticket } = context.get("rights");

    const rows = await db
      .select()
      .from(tickets)
      .where(drizzle(ticket.read, tickets))
      .orderBy(asc(tickets.id));

    return context.json(rows.map((row) => ticket.pick(row)));
  })
  .post("/tickets", needs("ticket.create", readNewTicket), async (context) => {
    const { title, team, author } = context.get("ticket");
    const id = randomUUID();

    await db.insert(tickets).values({ id, title, team, author });

    return context.json({ id });
  })
  .get("/tickets/:id", needs("ticket.read", findTicket), (context) =>
    context.json(context.get("rights").ticket.pick(context.get("ticket"))),
  )
  .patch("/tickets/:id", changeTicket, async (context) => {
    await db
      .update(tickets)
      .set(context.get("changes"))
      .where(eq(tickets.id, context.get("ticket").id));

    return context.json({ status: "ok" });
  })
  .post("/tickets/:id/reply", needs("ticket.reply", findTicket), (context) =>
    context.json({ status: "ok", sent: context.get("ticket").id }),
  )
  .post(
    "/tickets/:id/close",
    needs("ticket.close", findTicket),
    async (context) => {
      await db
        .update(tickets)
        .set({ state: "closed" })
        .where(eq(tickets.id, context.get("ticket").id));

      return context.json({ status: "ok" });
    },
  )
  .delete(
    "/tickets/:id",
    needs("ticket.delete", findTicket),
    async (context) => {
      await db.delete(tickets).where(eq(tickets.id, context.get("ticket").id));

      return context.json({ status: "ok" });
    },
  )

  .patch(
    "/folders/:id",
    needs("folder.rename", findFolder, {
      changes: async ({ req }) => FolderChanges.parse(await req.json()),
    }),
    async (context) => {
      await db
        .update(folders)
        .set(context.get("changes"))
        .where(eq(folders.id, context.get("folder").id));

      return context.json({ status: "ok" });
    },
  )
  .delete(
    "/folders/:id",
    needs("folder.delete", findFolder),
    async (context) => {
      await db.delete(folders).where(eq(folders.id, context.get("folder").id));

      return context.json({ status: "ok" });
    },
  )

  .get("/teams/:id/people", needs("team.invite", findTeam), async (context) => {
    const everybody = await db
      .select({ id: people.id, name: people.name, role: roles.role })
      .from(people)
      .leftJoin(roles, isIn(people.id, context.get("team").id))
      .orderBy(asc(people.id));

    return context.json(everybody);
  })
  .put(
    "/teams/:id/people/:person",
    // The body first. `needs` loads the rights after it.
    validator("json", (value) => Membership.parse(value)),
    needs("team.invite", findTeam),
    async (context) => {
      const { role } = context.req.valid("json");
      const team = context.get("team");
      const person = context.req.param("person");
      const by = getPerson(context) ?? "";

      const decision = await changeRoles(
        person,
        async (tx) => {
          // Once more, because somebody may have taken a role away from whoever asks.
          const { invite, give } = grant.with(await loadRights(by, tx)).team;

          const before = await tx
            .select({ role: roles.role })
            .from(roles)
            .where(isIn(person, team.id));

          // Who takes a role away has to be able to give it, or an agent removes the lead.
          const answer = every(
            invite(team),
            ...before.map((one) => give(one.role, team)),
            ...(role === null ? [] : [give(role, team)]),
          );

          if (answer.status !== "yes") {
            return answer;
          }

          await tx.delete(roles).where(isIn(person, team.id));

          if (role !== null) {
            const place: Role["on"] = { type: "team", id: team.id };

            await tx.insert(roles).values({ person, role, place });
          }

          return answer;
        },
        { by },
      );

      if (decision.status !== "yes") {
        return context.json({ status: "forbidden", because: "give" }, 403);
      }

      return context.json({ status: "ok" });
    },
  )
  .onError((error, context) => {
    if (error instanceof z.ZodError) {
      return context.json({ status: "invalid" }, 400);
    }

    throw error;
  });
