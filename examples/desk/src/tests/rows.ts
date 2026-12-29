import { createRows } from "@priemskiyyy/grant/testing";
import { grant } from "src/server/grant";
import type { Ticket } from "src/types/Ticket";

export const mine: Ticket = {
  id: "k1",
  title: "The invoice has no name",
  team: "support",
  author: "cleo",
  assignee: "cleo",
  state: "open",
  note: "Asked twice.",
};

const other: Ticket = {
  ...mine,
  id: "k2",
  author: "eve",
  assignee: "bob",
  state: "closed",
};

/** As different as the rules can see: one ticket for each value where a rule changes its mind. */
export const rows = createRows({
  grant,
  type: "ticket",
  rows: [mine, other],
  who: { id: "cleo" },
});
