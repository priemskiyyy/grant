import type { TestPerson } from "@priemskiyyy/grant/testing";
import { eq } from "drizzle-orm";
import type { resources } from "src/resources";
import { app } from "src/server/app";
import { changeRoles } from "src/server/changeRoles";
import { roles } from "src/server/tables";
import type { Role } from "src/types/Role";

type Somebody = TestPerson<typeof resources>;

/** Who got which roles last, as text. */
const written = new Map<string, string>();

/** From now on they have these roles, and no others. */
export const setRoles = async (person: string, held: Role[]) => {
  await changeRoles(person, async (tx) => {
    await tx.delete(roles).where(eq(roles.person, person));

    if (held.length > 0) {
      await tx.insert(roles).values(
        held.map(({ role, on, until }) => ({
          person,
          role,
          place: on,
          until,
        })),
      );
    }
  });

  written.set(person, JSON.stringify(held));
};

/** One request, as a browser with the cookie of this person sends it. */
export const ask = (
  who: string | null,
  method: string,
  path: string,
  body?: unknown,
) =>
  app.request(`/api${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(who !== null && { cookie: `person=${who}` }),
    },
    ...(body !== undefined &&
      method !== "GET" && { body: JSON.stringify(body) }),
  });

/** The same for somebody out of `attack`: their roles are written into the database first. */
export const askAs = async (
  { loaded: { who, held } }: Somebody,
  method: string,
  path: string,
  body?: unknown,
) => {
  // An attack asks a lot as the same person, and one write is enough for that.
  if (who !== null && written.get(who.id) !== JSON.stringify(held)) {
    await setRoles(who.id, held);
  }

  return ask(who?.id ?? null, method, path, body);
};
