import { TicketRow } from "src/web/TicketRow";
import { useList } from "src/web/useList";
import { z } from "zod";

const Rows = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    team: z.string(),
    author: z.string(),
    assignee: z.string().nullable(),
    state: z.enum(["open", "closed"]),
    note: z.string().optional(),
  }),
);

export const Tickets = () => {
  const { rows, isOld, reload } = useList("/tickets", Rows);

  return (
    <section>
      <h2>Tickets</h2>
      {isOld ? <p role="alert">This list may be old.</p> : null}
      {rows.length === 0 ? <p>None that you may see.</p> : null}
      <ul>
        {rows.map((ticket) => (
          <TicketRow key={ticket.id} ticket={ticket} onChange={reload} />
        ))}
      </ul>
    </section>
  );
};
