import { GrantError } from "src/errors/GrantError";
import { readResources } from "src/rules/readResources";
import { expect, test } from "vitest";

const read = (definition: object) => () =>
  readResources({ ticket: { can: ["read"], roles: {}, ...definition } });

const rule = (where: unknown) => ({ roles: { a: { read: where } } });

const MISTAKES: [string, () => unknown][] = [
  ["no rules at all", () => readResources(undefined)],
  ["something that is no resource", () => readResources({ ticket: "read" })],
  [
    "a dot in the name of a resource",
    () => readResources({ "a.b": { can: [], roles: {} } }),
  ],
  [
    "a resource without a name",
    () => readResources({ "": { can: [], roles: {} } }),
  ],
  [
    "a resource that would be a promise",
    () => readResources({ then: { can: [], roles: {} } }),
  ],
  ["no list of actions", read({ can: "read" })],
  ["an action that is no text", read({ can: [1] })],
  ["an action with the name of a function of Grant", read({ can: ["pick"] })],
  ["another one", read({ can: ["give"] })],
  ["an action that would be a promise", read({ can: ["then"] })],
  ["a dot in an action", read({ can: ["read.all"] })],
  ["an action without a name", read({ can: [""] })],
  ["no roles", read({ roles: undefined })],
  ["a typing mistake in a word", read({ nevr: { read: {} } })],
  [
    "a typing mistake in a lock",
    read({ roles: { a: ["read"] }, only: { note: { raed: ["a"] } } }),
  ],
  ["roles as a list", read({ roles: ["a"] })],
  ["a role that is nothing", read({ roles: { a: null } })],
  ["a role with an unknown action", read({ roles: { a: ["wirte"] } })],
  [
    "conditions for an unknown action",
    read({ roles: { a: { wirte: "always" } } }),
  ],
  ["a function as a rule", read(rule(() => true))],
  ["another word for always", read(rule("yes"))],
  ["a rule without a condition", read(rule({}))],
  ["one of several without a condition", read(rule([{ state: "open" }, {}]))],
  ["a condition without a value", read(rule({ state: undefined }))],
  ["a condition without a word", read(rule({ state: {} }))],
  ["an unknown word", read(rule({ size: { gt: 1 } }))],
  ["a word beside a fact", read(rule({ owner: { my: "id", not: "ada" } }))],
  [
    "a word beside a fact under not",
    read(rule({ owner: { not: { my: "id", in: [] } } })),
  ],
  ["the name of an object as a word", read(rule({ size: { toString: 1 } }))],
  ["text with a size", read(rule({ day: { lte: "2027-01-01" } }))],
  ["no number with a size", read(rule({ size: { gte: NaN } }))],
  ["a moment", read(rule({ since: new Date(0) }))],
  ["a list where one value belongs", read(rule({ state: ["open"] }))],
  ["a list in has", read(rule({ tags: { has: ["a"] } }))],
  ["one value where a list belongs", read(rule({ state: { in: "open" } }))],
  ["a moment in a list", read(rule({ since: { in: [new Date(0)] } }))],
  ["a moment under not", read(rule({ since: { not: new Date(0) } }))],
  ["never for an unknown action", read({ never: { wirte: {} } })],
  ["never as a list", read({ never: [] })],
  ["never without names", read({ never: { read: [{ state: "open" }] } })],
  ["never with a function", read({ never: { read: { a: () => true } } })],
  ["a parent without a field", read({ inside: { team: 1 } })],
  ["a parent with another word", read({ inside: { team: { in: "teams" } } })],
  [
    "a parent with two words",
    read({ inside: { team: { has: "teams", shared: "guests" } } }),
  ],
  [
    "a parent that is shared twice",
    read({ inside: { team: { shared: { shared: "guests" } } } }),
  ],
  ["a parent shared with nobody", read({ inside: { team: { shared: null } } })],
  ["a lock that is no object", read({ only: { note: ["a"] } })],
  ["a lock that is no list", read({ only: { note: { read: "a" } } })],
  [
    "a lock for an unknown role",
    read({ roles: { a: ["read"] }, only: { note: { read: ["b"] } } }),
  ],
  [
    "a role that writes what it does not see",
    read({
      roles: { a: ["read"], b: ["read"] },
      only: { note: { read: ["a"], write: ["a", "b"] } },
    }),
  ],
];

test.each(MISTAKES)("%s is refused when the app starts", (_, run) => {
  expect(run).toThrow(GrantError);
  expect(run).toThrow(expect.objectContaining({ code: "bad resources" }));
});

// Whoever made the mistake reads only this.
test("what it says about each of them", () => {
  const said = MISTAKES.map(([name, run]) => {
    try {
      return [name, run()];
    } catch (error) {
      return [name, error];
    }
  });

  expect(Object.fromEntries(said)).toMatchSnapshot();
});

test("what is right is read once", () => {
  const [plan] = readResources({
    ticket: {
      can: ["read", "close"],
      roles: {
        a: { read: { owner: { my: "id" } }, close: undefined },
        b: "everything",
      },
      never: { close: { locked: { isLocked: true } } },
      inside: { team: ["team", { shared: { has: "teams" } }] },
      only: { note: { write: ["a"] } },
    },
  });

  expect(plan?.roles.get("a")?.rules.has("close")).toBe(false);
  expect(plan?.locks.get("note")).toEqual({ read: null, write: ["a"] });
  expect(plan?.ways.get("team")).toEqual([
    { field: "team", op: "is", isShared: false },
    { field: "teams", op: "has", isShared: true },
  ]);
});

test("a never without a condition forbids always", () => {
  const [plan] = readResources({
    ticket: { can: ["read"], roles: {}, never: { read: { closed: {} } } },
  });

  expect(plan?.nevers.get("read")?.get("closed")).toEqual([]);
});
