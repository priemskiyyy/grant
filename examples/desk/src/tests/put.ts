import { isDeepStrictEqual } from "node:util";
import { eq } from "drizzle-orm";
import { db } from "src/server/db";
import { folders, tickets } from "src/server/tables";
import type { Folder } from "src/types/Folder";
import type { Ticket } from "src/types/Ticket";

/** From now on these are the tickets, and there are no others. What the request before did is gone. */
export const putTickets = async (rows: Ticket[]) => {
  await db.delete(tickets);
  await db.insert(tickets).values(rows);
};

/** Whether a ticket is still as it was put there. A route that writes and then says no has to be noticed, too. */
export const isUntouched = async (row: Ticket) => {
  const [found] = await db.select().from(tickets).where(eq(tickets.id, row.id));

  return isDeepStrictEqual(found, row);
};

export const putFolders = async (rows: Folder[]) => {
  await db.delete(folders);
  await db.insert(folders).values(rows);
};
