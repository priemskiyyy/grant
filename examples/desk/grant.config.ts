import { defineConfig } from "@priemskiyyy/grant-cli";
import { eq } from "drizzle-orm";
import { db } from "src/server/db";
import { grant } from "src/server/grant";
import { loadHeld } from "src/server/loadRights";
import { seed } from "src/server/seed";
import { folders, tickets } from "src/server/tables";

// The database of this example is empty in every new process.
await seed();

export default defineConfig({
  grant,
  find: {
    ticket: async (id) => {
      const [ticket] = await db
        .select()
        .from(tickets)
        .where(eq(tickets.id, id));

      return ticket;
    },
    folder: async (id) => {
      const [folder] = await db
        .select()
        .from(folders)
        .where(eq(folders.id, id));

      return folder;
    },
  },
  held: loadHeld,
});
