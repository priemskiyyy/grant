import { Grant } from "src/Grant";
import { me } from "src/rules/me";
import { my } from "src/rules/my";
import { resource } from "src/rules/resource";
import { attack } from "src/testing/attack";
import { attackGive } from "src/testing/attackGive";
import { attackList } from "src/testing/attackList";
import { createPeople } from "src/testing/createPeople";
import { createRows } from "src/testing/createRows";
import { plant } from "src/testing/plant";
import { stress } from "src/testing/stress";
import type { HeldOf } from "src/types/HeldOf";
import type { TestPerson } from "src/types/TestPerson";
import { expectTypeOf } from "vitest";

type Doc = { id: string; team: string; author: string; size: number };

const plain = {
  doc: resource<Doc>()({
    can: ["read", "change"],
    roles: { editor: "everything", viewer: { read: { author: me } } },
    inside: { team: "team" },
  }),
};

const factual = {
  doc: resource<Doc, { id: string; limit: number }>()({
    can: ["read"],
    roles: { viewer: { read: { size: { lte: my("limit") } } } },
  }),
};

const grant = new Grant({ resources: plain });
const other = new Grant({ resources: factual });
const row: Doc = { id: "d1", team: "t1", author: "ada", size: 1 };
const rows = [row];

/** Somebody that a test writes down itself, without rules. The end is what a database has, and no `Date`. */
export const person: TestPerson = {
  name: "an editor",
  loaded: {
    who: null,
    held: [{ role: "editor", on: "everywhere", until: null }],
  },
};

expectTypeOf(person.loaded.held[0]?.until).toEqualTypeOf<
  number | null | undefined
>();

/** Never run: only the types are asked. */
export const contracts = [
  // `next` is there, and only an action that there is can have a move.
  () =>
    attack({
      grant,
      type: "doc",
      rows,
      moves: { change: [{ team: "t2" }] },
      ask: ({ action, next }) => action === "read" || next?.team === "t2",
    }),

  () =>
    attack({
      grant,
      type: "doc",
      rows,
      actions: ["change"],
      ask: ({ action, person }) => {
        // A table of requests has to have a line only for what is asked.
        expectTypeOf(action).toEqualTypeOf<"change">();
        // They fit into a table that is typed by the rules.
        expectTypeOf(person.loaded.held).toEqualTypeOf<
          HeldOf<typeof plain>[]
        >();

        return true;
      },
    }),

  () =>
    attack({
      grant,
      type: "doc",
      rows,
      actions: ["read"],
      // @ts-expect-error a move of an action that nobody asks for
      moves: { change: [{ team: "t2" }] },
      ask: () => true,
    }),

  () =>
    attack({
      grant,
      type: "doc",
      rows,
      // @ts-expect-error a move of an action that there is not
      moves: { move: [{ team: "t2" }] },
      ask: () => true,
    }),

  () =>
    attack({
      grant,
      type: "doc",
      rows,
      // @ts-expect-error a move into a field that there is not
      moves: { change: [{ tema: "t2" }] },
      ask: () => true,
    }),

  () =>
    attack({
      grant,
      type: "doc",
      rows,
      // @ts-expect-error an action that there is not
      actions: ["delete"],
      ask: () => true,
    }),

  () =>
    // @ts-expect-error a rule looks at `limit`, so the person of the test needs one
    attack({ grant: other, type: "doc", rows, ask: () => true }),

  () =>
    attack({
      grant: other,
      type: "doc",
      rows,
      who: { id: "ada", limit: 3 },
      ask: () => true,
    }),

  () =>
    attack({
      grant: other,
      type: "doc",
      rows,
      people: createPeople({
        grant: other,
        type: "doc",
        row,
        who: { id: "ada", limit: 3 },
      }),
      ask: ({ person }) => person.loaded.who?.limit === 3,
    }),

  // @ts-expect-error a list without its action
  () => attackList({ grant, type: "doc", rows, ask: () => [] }),

  () =>
    attackGive({
      grant,
      type: "doc",
      action: "change",
      rows,
      roles: ["viewer"],
      ask: ({ role, until }) => role === "editor" && until === null,
    }),

  () =>
    attackGive({
      grant,
      type: "doc",
      action: "change",
      rows,
      // @ts-expect-error a role that is nowhere in the rules
      roles: ["veiwer"],
      ask: () => true,
    }),

  () =>
    attackGive({
      grant,
      type: "doc",
      // @ts-expect-error an action that this type does not have
      action: "fly",
      rows,
      ask: () => true,
    }),

  () =>
    createPeople({
      grant,
      type: "doc",
      row,
      // @ts-expect-error a role of a customer with an action that there is not
      custom: [{ name: "Night", can: ["doc.fly"] }],
    }),

  // @ts-expect-error an object without all of its fields
  () => createRows({ grant, type: "doc", rows: [{ id: "d1" }] }),

  () =>
    stress({
      grant,
      type: "doc",
      rows,
      become: ({ person }) => {
        person.loaded.held.at(0);
      },
      // @ts-expect-error it has to say whether it was done
      ask: () => "yes",
    }),

  () =>
    plant({
      resources: plain,
      type: "doc",
      check: (one) => [one.blank().doc.read.ever().status],
    }),

  // @ts-expect-error a resource that there is not
  () => plant({ resources: plain, type: "dog", check: () => [] }),

  () =>
    plant({
      resources: plain,
      type: "doc",
      // @ts-expect-error an action that a doc does not have
      actions: ["delete"],
      check: () => [],
    }),
];
