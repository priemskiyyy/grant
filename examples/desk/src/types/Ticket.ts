export type Ticket = {
  id: string;
  title: string;
  team: string;
  author: string;
  assignee: string | null;
  state: "open" | "closed";
  /** What the team says among itself. No customer sees it. */
  note: string;
};
