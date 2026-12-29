import { resource } from "src/rules/resource";
import { resources } from "src/stories/inbox.fixture";
import { compareLocks } from "src/testing/compareLocks";
import { createLock } from "src/testing/createLock";
import { findPlan } from "src/testing/internal/findPlan";
import { writeResource } from "src/testing/internal/writeResource";
import { expect, test } from "vitest";

type Doc = { id: string; team: string; state: "open" | "done"; note: string };

const of = resource<Doc>();

const before = createLock({
  doc: of({
    can: ["read", "write"],
    roles: {
      boss: "everything",
      editor: { read: "always", write: { team: "a" } },
    },
    never: { write: { done: { state: "done" } } },
    inside: { team: "team" },
    only: { note: { read: ["editor"] } },
  }),
});

test("every fact of the rules is a line that a review can read", () => {
  expect(createLock(resources)).toMatchSnapshot();
});

test("rules that mean the same have the same lock", () => {
  expect(
    createLock({
      doc: of({
        only: { note: { read: ["boss", "editor"] } },
        inside: { team: ["team", "team"] },
        never: { write: { done: { state: { in: ["done"] } } } },
        roles: {
          editor: { write: [{ team: "a" }, { team: "a" }], read: "always" },
          boss: ["write", "read"],
        },
        can: ["write", "read"],
      }),
    }),
  ).toEqual(before);
});

test("a place that is only a share from now on is a line in the review", () => {
  const shared = createLock({
    doc: of({ can: ["read"], roles: {}, inside: { team: { shared: "team" } } }),
  });

  const home = createLock({
    doc: of({ can: ["read"], roles: {}, inside: { team: "team" } }),
  });

  expect(compareLocks(home, shared)).toEqual([
    {
      change: "other",
      fact: "doc inside team",
      before: ["team is its id"],
      after: ["team is its id, shared"],
    },
  ]);
});

test("a share is still one when `plant` writes the rules back", () => {
  const rules = {
    doc: of({ can: ["read"], roles: {}, inside: { team: { shared: "team" } } }),
  };

  expect(createLock({ doc: writeResource(findPlan(rules, "doc")) })).toEqual(
    createLock(rules),
  );
});

test("what changed, and whether somebody may do more", () => {
  const after = createLock({
    doc: of({
      can: ["read", "write"],
      roles: {
        boss: ["read"],
        editor: {
          read: { team: "a" },
          write: [{ team: "a" }, { state: "open" }],
        },
        viewer: ["read"],
      },
      never: {
        write: { done: { state: "done", team: "a" } },
        read: { closed: {} },
      },
      inside: { team: "team", other: { is: "x" }.is === "x" ? "id" : "team" },
      only: { note: { read: ["editor", "viewer"], write: ["editor"] } },
    }),
  });

  expect(compareLocks(before, before)).toEqual([]);
  expect(compareLocks(before, after)).toMatchInlineSnapshot(`
    [
      {
        "after": [
          "id is its id",
        ],
        "before": null,
        "change": "more",
        "fact": "doc inside other",
      },
      {
        "after": [
          "editor",
          "viewer",
        ],
        "before": [
          "boss",
          "editor",
        ],
        "change": "other",
        "fact": "doc.note only read",
      },
      {
        "after": [
          "editor",
        ],
        "before": null,
        "change": "less",
        "fact": "doc.note only write",
      },
      {
        "after": [
          "team is "a"",
        ],
        "before": [
          "always",
        ],
        "change": "less",
        "fact": "doc.read by editor",
      },
      {
        "after": [
          "always",
        ],
        "before": null,
        "change": "more",
        "fact": "doc.read by viewer",
      },
      {
        "after": [],
        "before": null,
        "change": "less",
        "fact": "doc.read never closed",
      },
      {
        "after": null,
        "before": [
          "always",
        ],
        "change": "less",
        "fact": "doc.write by boss",
      },
      {
        "after": [
          "state is "open"",
          "team is "a"",
        ],
        "before": [
          "team is "a"",
        ],
        "change": "more",
        "fact": "doc.write by editor",
      },
      {
        "after": [
          "state is "done"",
          "team is "a"",
        ],
        "before": [
          "state is "done"",
        ],
        "change": "more",
        "fact": "doc.write never done",
      },
    ]
  `);

  const { more, less } = { more: "less", less: "more" };

  // Backwards, everything is the other way round.
  expect(compareLocks(after, before).map(({ change }) => change)).toEqual(
    compareLocks(before, after).map(
      ({ change }) => ({ more, less, other: "other" })[change],
    ),
  );
});

test("one condition for another one is neither more nor less", () => {
  expect(
    compareLocks(
      { "doc.read by a": ["x is 1"] },
      { "doc.read by a": ["y is 1"] },
    ),
  ).toEqual([
    {
      change: "other",
      fact: "doc.read by a",
      before: ["x is 1"],
      after: ["y is 1"],
    },
  ]);
});

test("a name with a space or a dot is in quotes, so it is never taken for a word", () => {
  const lock = createLock({
    "a doc": of({ can: ["read"], roles: { "x never y": ["read"] } }),
  });

  expect(lock).toEqual({ '"a doc".read by "x never y"': ["always"] });
  expect(compareLocks({}, lock)).toMatchObject([{ change: "more" }]);
});
