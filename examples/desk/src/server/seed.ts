import { db } from "src/server/db";
import { folders, people, roles, teams, tickets } from "src/server/tables";

/** Everything as it is on the first morning. */
export const seed = async () => {
  await db.delete(folders);
  await db.delete(tickets);
  await db.delete(roles);
  await db.delete(teams);
  await db.delete(people);

  await db.insert(people).values([
    { id: "ada", name: "Ada" },
    { id: "bob", name: "Bob" },
    { id: "cleo", name: "Cleo" },
    { id: "eve", name: "Eve" },
  ]);
  await db.insert(teams).values([
    { id: "support", name: "Support" },
    { id: "sales", name: "Sales" },
  ]);
  await db.insert(roles).values([
    { person: "ada", role: "admin", place: "everywhere" },
    { person: "bob", role: "lead", place: { type: "team", id: "support" } },
    { person: "cleo", role: "agent", place: { type: "team", id: "support" } },
    { person: "eve", role: "customer", place: "everywhere" },
  ]);
  await db.insert(tickets).values([
    {
      id: "k1",
      title: "The invoice has no name",
      team: "support",
      author: "eve",
      assignee: "cleo",
      note: "She asked twice.",
    },
    {
      id: "k2",
      title: "Where is my parcel?",
      team: "support",
      author: "eve",
      assignee: "bob",
    },
    {
      id: "k3",
      title: "A price for 200 chairs",
      team: "sales",
      author: "eve",
      note: "Do not go below 10%.",
    },
    {
      id: "k4",
      title: "The door does not open",
      team: "support",
      author: "ada",
      assignee: "cleo",
      state: "closed",
    },
  ]);
  await db.insert(folders).values([
    { id: "f1", name: "Answers", team: "support", owner: "bob" },
    {
      id: "f2",
      name: "Contracts",
      team: "sales",
      owner: "ada",
      isLocked: true,
    },
  ]);
};
