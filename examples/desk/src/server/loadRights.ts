import type { AdapterAnswer, Held } from "@priemskiyyy/grant";
import { eq } from "drizzle-orm";
import type { resources } from "src/resources";
import { db } from "src/server/db";
import { people, roles } from "src/server/tables";

type Row = typeof roles.$inferSelect;

/** A row of the table, as Grant reads it. It holds what the database holds, also a role that the code no longer has. */
const readRole = ({ role, place, until }: Row): Held => ({
  role,
  on: place,
  until,
});

/** Every role of everybody, for `grant unknown`. */
export const loadHeld = async (): Promise<Held[]> => {
  const rows = await db.select().from(roles);

  return rows.map(readRole);
};

/** What somebody may do, in one query, so that the revision and the roles are from the same moment. Inside of a transaction, hand that one in. */
export const loadRights = async (
  who: string,
  from: Pick<typeof db, "select"> = db,
): Promise<AdapterAnswer<typeof resources>> => {
  const rows = await from
    .select({ revision: people.revision, held: roles })
    .from(people)
    .leftJoin(roles, eq(roles.person, people.id))
    .where(eq(people.id, who));

  const [first] = rows;

  if (first === undefined) {
    throw new Error("Nobody has this id.");
  }

  const held = rows.flatMap((row) => {
    // Somebody without a role comes back as one row with nothing in it.
    if (row.held === null) {
      return [];
    }

    return [readRole(row.held)];
  });

  return { revision: first.revision, who: { id: who }, held };
};
