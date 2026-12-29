import { asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "src/server/db";
import { news } from "src/server/news";
import { people } from "src/server/tables";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** The one door for every change of what somebody may do. Nobody else changes the roles of these two until it is over: what `change` reads is still so when it writes. The pages hear of it when it is in the database. */
export const changeRoles = async <Result>(
  person: string,
  change: (tx: Transaction) => Promise<Result>,
  /** Who does it, when `change` asks for their rights. */
  { by = person }: { by?: string } = {},
): Promise<Result> => {
  const result = await db.transaction(async (tx) => {
    // Always in the same order, or two people who change each other wait for ever.
    await tx
      .select({ id: people.id })
      .from(people)
      .where(inArray(people.id, [person, by]))
      .orderBy(asc(people.id))
      .for("update");

    await tx
      .update(people)
      .set({ revision: sql`${people.revision} + 1` })
      .where(eq(people.id, person));

    return change(tx);
  });

  news.tell(`rights:${person}`);

  return result;
};
