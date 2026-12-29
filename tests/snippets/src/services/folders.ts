import { eq } from "drizzle-orm";
import { Effect } from "effect";
import { db } from "src/server/db";
import { folders, tickets } from "src/server/tables";
import type { Folder } from "src/types/Folder";

export const findFolder = (id: string) =>
  Effect.promise(async () => {
    const [folder] = await db.select().from(folders).where(eq(folders.id, id));

    return folder;
  });

export const findTicket = (id: string) =>
  Effect.promise(async () => {
    const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));

    return ticket;
  });

export const deleteFolder = ({ id }: Folder) =>
  Effect.promise(() => db.delete(folders).where(eq(folders.id, id)));
