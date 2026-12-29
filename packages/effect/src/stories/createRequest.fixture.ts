import type { Ticket } from "src/stories/desk.fixture";

type Attempt = {
  action: "create" | "read" | "reply" | "edit" | "delete" | "list";
  who: string | null;
  row: Ticket;
  changes?: object | null;
};

const ROUTES = {
  list: { method: "GET", path: () => "" },
  create: { method: "POST", path: () => "" },
  read: { method: "GET", path: (id: string) => `/${id}` },
  reply: { method: "POST", path: (id: string) => `/${id}/reply` },
  edit: { method: "PATCH", path: (id: string) => `/${id}` },
  delete: { method: "DELETE", path: (id: string) => `/${id}` },
};

const createBody = ({ action, row, changes }: Attempt) => {
  if (action === "create") {
    return { body: JSON.stringify(row) };
  }

  if (action === "edit") {
    return { body: JSON.stringify(changes ?? {}) };
  }

  return {};
};

/** What somebody sends to a help desk, whoever built it. */
export const createRequest = (attempt: Attempt): Request => {
  const { action, who, row } = attempt;
  const { method, path } = ROUTES[action];

  return new Request(`http://desk.test/tickets${path(row.id)}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(who !== null && { "x-session": who }),
    },
    ...createBody(attempt),
  });
};
