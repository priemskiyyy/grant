import { Grant, me, resource } from "@priemskiyyy/grant";
import { defineConfig } from "src/defineConfig";
import { expectTypeOf } from "vitest";

type Ticket = { id: string; team: string; assignee: string | null };

type Person = { id: string; teams: string[] };

const ticket = resource<Ticket, Person>()({
  can: ["read", "reply"],
  roles: { agent: { read: "always", reply: { assignee: me } } },
});

type Team = { id: string };

const team = resource<Team>()({
  can: ["read"],
  roles: { member: ["read"] },
});

const grant = new Grant({ resources: { ticket, team } });
const rows: Ticket[] = [];
const who: Person = { id: "ada", teams: [] };

export const config = defineConfig({
  grant,
  find: { ticket: async () => rows[0] },
  attack: {
    ticket: {
      who,
      rows,
      ask: ({ person, action, row }) => {
        expectTypeOf(action).toEqualTypeOf<"read" | "reply">();
        expectTypeOf(row).toEqualTypeOf<Ticket>();

        expectTypeOf(person.loaded.who?.teams).toEqualTypeOf<
          string[] | undefined
        >();

        return true;
      },
    },
  },
  stress: {
    ticket: {
      who,
      rows,
      actions: ["reply"],
      become: ({ who: id }) => {
        expectTypeOf(id).toEqualTypeOf<string>();
      },
      ask: ({ action }) => action === "reply",
    },
  },
});

const small = new Grant({ resources: { team } });

// Without facts about a person, `who` may be left out, and `ask` knows as much as before.
defineConfig({
  grant: small,
  attack: {
    team: {
      rows: [],
      ask: ({ person, action, row }) => {
        expectTypeOf(person.loaded.who?.id).toEqualTypeOf<string | undefined>();
        expectTypeOf(action).toEqualTypeOf<"read">();
        expectTypeOf(row).toEqualTypeOf<Team>();

        return true;
      },
    },
  },
});

defineConfig({
  grant: small,
  attack: {
    // @ts-expect-error your own people, or everybody made from one: not both
    team: { rows: [], people: [], who: { id: "ada" }, ask: () => true },
  },
});

// @ts-expect-error without a Grant there is nothing to ask
defineConfig({ attack: {} });

defineConfig({
  grant,
  find: {
    // @ts-expect-error there is no such resource
    tickets: () => null,
  },
});

defineConfig({
  grant,
  find: {
    // @ts-expect-error that is another object
    ticket: () => ({ id: "k1" }),
  },
});

defineConfig({
  grant,
  attack: {
    // @ts-expect-error the rules look at the teams of a person, so somebody has to say them
    ticket: { rows, ask: () => true },
  },
});

defineConfig({
  grant,
  attack: {
    ticket: {
      who,
      rows,
      // @ts-expect-error there is no such action
      actions: ["fly"],
      ask: () => true,
    },
  },
});
