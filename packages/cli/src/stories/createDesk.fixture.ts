import { Grant, me, my, resource } from "@priemskiyyy/grant";
import type { Held } from "@priemskiyyy/grant";
import { createMockAdapter } from "@priemskiyyy/grant/mock";
import { defineConfig } from "src/defineConfig";

export type Ticket = {
  id: string;
  team: string;
  assignee: string | null;
  state: string;
  note: string;
};

type Person = { id: string; teams: string[] };

const ticket = resource<Ticket, Person>()({
  can: ["read", "reply", "delete"],
  roles: {
    agent: { read: "always", reply: [{ assignee: me }, { team: my("teams") }] },
    admin: "everything",
  },
  inside: { team: "team" },
  never: { reply: { closed: { state: "closed" } } },
  only: { note: { read: ["admin"] } },
});

const team = resource<{ id: string; name: string }, Person>()({
  can: ["read"],
  roles: { member: ["read"] },
  // It comes from another system.
  only: { name: { write: [] } },
});

const resources = { ticket, team };

const rows: Ticket[] = [
  { id: "k1", team: "t1", assignee: "ada", state: "open", note: "vip" },
  { id: "k2", team: "t2", assignee: null, state: "open", note: "" },
  { id: "k3", team: "t1", assignee: "bob", state: "closed", note: "" },
  { id: "k4", team: "t1", assignee: "bob", state: "open", note: "" },
  { id: "k5", team: "t2", assignee: "ada", state: "open", note: "" },
];

const ADA: Person = { id: "ada", teams: ["t1"] };

type Mistakes = {
  /** The route for deleting forgot to ask. */
  forgets?: boolean;
  /** The server keeps the rights of the first question. */
  remembers?: boolean;
};

/** A help desk with a server in memory, and the config of its command. */
export const createDesk = ({ forgets, remembers }: Mistakes = {}) => {
  const database = createMockAdapter<typeof resources>();
  const grant = new Grant({ resources, adapter: database.adapter });
  const held = new Map<string, Held[]>();
  const kept = new Map<string, Held[]>();
  const log: string[] = [];

  database.change({
    who: ADA,
    held: [{ role: "agent", on: { type: "team", id: "t1" } }],
  });

  const readHeld = (who: string) => {
    const now = held.get(who) ?? [];

    if (remembers !== true) {
      return now;
    }

    const first = kept.get(who) ?? now;

    kept.set(who, first);

    return first;
  };

  const config = defineConfig({
    grant,
    find: { ticket: (id) => rows.find((row) => row.id === id) },
    attack: {
      team: {
        who: ADA,
        rows: [{ id: "t1", name: "Support" }],
        ask: ({ person, row }) =>
          grant.with(person.loaded).team.read(row).status === "yes",
      },
      ticket: {
        who: ADA,
        rows,
        ask: ({ person, action, row }) => {
          if (forgets === true && action === "delete") {
            return true;
          }

          return grant.with(person.loaded).ticket[action](row).status === "yes";
        },
      },
    },
    attackList: {
      ticket: {
        who: ADA,
        action: "read",
        rows,
        ask: ({ person }) => {
          const { read } = grant.with(person.loaded).ticket;

          return rows.flatMap((row) => {
            if (read(row).status !== "yes") {
              return [];
            }

            return [row.id];
          });
        },
      },
    },
    attackFields: {
      ticket: {
        who: ADA,
        action: "read",
        rows,
        ask: ({ person, row }) => {
          const rights = grant.with(person.loaded);

          if (rights.ticket.read(row).status !== "yes") {
            return null;
          }

          return rights.ticket.pick(row);
        },
      },
    },
    stress: {
      ticket: {
        who: ADA,
        rows,
        become: ({ who, person }) => {
          held.set(who, person.loaded.held);
        },
        ask: ({ who, action, row }) =>
          grant
            .with({ who: { ...ADA, id: who }, held: readHeld(who) })
            .ticket[action](row).status === "yes",
      },
    },
    except: {
      team: [
        "team.name only write: everybody",
        "team.name only write: also member",
      ],
    },
    held: async () => [
      { role: "agent", on: "everywhere" },
      { role: "ghost", on: "everywhere" },
    ],
    close: () => {
      log.push("closed");
    },
  });

  return { config, database, log };
};
