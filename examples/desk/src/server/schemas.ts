import { z } from "zod";

/** What somebody may send. The rules see what comes out of these, and never what came in. */
export const NewTicket = z.object({
  title: z.string().min(1).max(200),
  team: z.string(),
});

export const TicketChanges = z
  .object({
    title: z.string().min(1).max(200),
    team: z.string(),
    assignee: z.string().nullable(),
    note: z.string().max(2000),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0);

export const FolderChanges = z.object({ name: z.string().min(1).max(200) });

/** What somebody is in one team, or `null` for nothing. */
export const Membership = z.object({
  role: z.enum(["lead", "agent"]).nullable(),
});
