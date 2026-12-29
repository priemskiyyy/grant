import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "src/server/db";
import { folders, teams, tickets } from "src/server/tables";

const getId = ({ req }: Context) => req.param("id") ?? "";

export const findTicket = async (context: Context) => {
  const [ticket] = await db
    .select()
    .from(tickets)
    .where(eq(tickets.id, getId(context)));

  return ticket;
};

export const findFolder = async (context: Context) => {
  const [folder] = await db
    .select()
    .from(folders)
    .where(eq(folders.id, getId(context)));

  return folder;
};

export const findTeam = async (context: Context) => {
  const [team] = await db
    .select()
    .from(teams)
    .where(eq(teams.id, getId(context)));

  return team;
};
