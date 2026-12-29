import { useRights } from "@priemskiyyy/grant-react";
import type { Ticket } from "src/types/Ticket";
import { send } from "src/web/api";
import { AskButton } from "src/web/AskButton";

type TicketRowProps = {
  /** The server leaves out the note when this person may not see it. */
  ticket: Omit<Ticket, "note"> & { note?: string | undefined };
  onChange: () => void;
};

export const TicketRow = ({ ticket, onChange }: TicketRowProps) => {
  // No action looks at the note, so nobody has to know what is in it.
  const row = { ...ticket, note: ticket.note ?? "" };
  const reply = useRights((rights) => rights.ticket.reply(row));
  const close = useRights((rights) => rights.ticket.close(row));
  const remove = useRights((rights) => rights.ticket.delete(row));

  // After a no, the list is probably an old one.
  const press = (method: string, path: string) => () =>
    send(method, path).finally(onChange);

  const path = `/tickets/${ticket.id}`;

  return (
    <li data-ticket={ticket.id}>
      <div>
        <strong>{ticket.title}</strong>
        <small>
          {ticket.team}, {ticket.state}, for {ticket.assignee ?? "nobody yet"}
        </small>
        {ticket.note === undefined || ticket.note === "" ? null : (
          <em>{ticket.note}</em>
        )}
      </div>
      <div className="buttons">
        <AskButton decision={reply} onPress={press("POST", `${path}/reply`)}>
          Reply
        </AskButton>
        <AskButton decision={close} onPress={press("POST", `${path}/close`)}>
          Close
        </AskButton>
        <AskButton decision={remove} onPress={press("DELETE", path)}>
          Delete
        </AskButton>
      </div>
    </li>
  );
};
