import { DESK } from "src/desk";
import { readHeaders } from "src/readHeaders";
import { session } from "src/session";
import { z } from "zod";

const Tickets = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    team: z.string(),
    author: z.string(),
    assignee: z.string().nullable(),
    state: z.enum(["open", "closed"]),
    // The server leaves it out for somebody who may not see it.
    note: z.string().default(""),
  }),
);

/** The tickets that this person may see. The database decides, with the same rules. `null` when somebody else has the phone by now. */
export const loadTickets = async () => {
  const { person } = session;

  const response = await fetch(`${DESK}/api/tickets`, {
    headers: readHeaders(),
  });

  const tickets = Tickets.parse(await response.json());

  if (session.person !== person) {
    return null;
  }

  return tickets;
};
