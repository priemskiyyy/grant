import { Grant } from "src/Grant";
import { give } from "src/rights/give";
import { readResources } from "src/rules/readResources";
import { resource } from "src/rules/resource";
import type { Held } from "src/types/Held";
import { describe, expect, test } from "vitest";

type Folder = { id: string; team: string; parent: string | null; code: string };
type Page = { id: string; folder: string; code: string };

const folder = resource<Folder>()({
  can: ["read", "share"],
  roles: {
    owner: "everything",
    editor: ["read", "share"],
    viewer: ["read"],
    archivist: { read: { code: "a" } },
  },
  inside: { team: "team", folder: "parent" },
  only: { code: { read: ["owner", "archivist"] } },
});

const page = resource<Page>()({
  can: ["read", "publish"],
  roles: { owner: "everything", editor: "everything", viewer: ["read"] },
  inside: { folder: "folder" },
  only: { code: { read: ["owner"] } },
});

const grant = new Grant({ resources: { folder, page }, now: () => 100 });
const plans: Folder = { id: "f", team: "t", parent: "p", code: "b" };

const as = (...held: Held[]) => grant.with({ who: { id: "ada" }, held }).folder;

test("a role that I have, or a smaller one", () => {
  const editor = as({ role: "editor", on: { type: "folder", id: "f" } });

  expect(editor.give("editor", plans)).toEqual({ status: "yes" });
  expect(editor.give("viewer", plans)).toEqual({ status: "yes" });
  expect(editor.give("owner", plans)).toEqual({
    status: "no",
    because: "more than yours",
    // An editor of pages has everything there, and so also the code of a page.
    actions: ["folder.code:read"],
  });
  expect(editor.give("archivist", plans)).toMatchObject({
    actions: ["folder.code:read"],
  });
});

test("who may read some of them cannot let somebody read all of them", () => {
  const archivist = as({ role: "archivist", on: { type: "folder", id: "f" } });

  expect(archivist.give("archivist", plans)).toEqual({ status: "yes" });
  expect(archivist.give("viewer", plans)).toMatchObject({
    because: "more than yours",
    actions: ["folder.read", "page.read"],
  });
});

test("one step is one step: nobody gives a folder in their folder, because they do not reach what is in it", () => {
  const above = as({ role: "editor", on: { type: "folder", id: "p" } });
  const below = { ...plans, id: "g", parent: "f" };

  expect(above.read(plans)).toEqual({ status: "yes" });
  expect(above.read(below)).toMatchObject({ status: "no" });
  expect(above.give("viewer", plans)).toEqual({
    status: "no",
    because: "more than yours",
    actions: ["folder.read", "page.read"],
  });
});

test("a role from above works below when every object knows all that is above it, and not the other way round", () => {
  type File = { id: string; parents: string[] };

  const files = new Grant({
    resources: {
      file: resource<File>()({
        can: ["read"],
        roles: { editor: "everything" },
        inside: { file: { has: "parents" } },
      }),
    },
  });

  const file: File = { id: "f", parents: ["p"] };

  const above = files.with({
    who: { id: "ada" },
    held: [{ role: "editor", on: { type: "file", id: "p" } }],
  }).file;

  expect(above.give("editor", file)).toEqual({ status: "yes" });
  expect(above.give("editor", { ...file, parents: [] })).toMatchObject({
    because: "more than yours",
  });
  expect(above.give("editor", "everywhere")).toMatchObject({
    because: "more than yours",
  });
  expect(
    as({ role: "owner", on: "everywhere" }).give("owner", "everywhere"),
  ).toEqual({ status: "yes" });
});

test("a team gives no pages, because a page does not say in which team it is", () => {
  expect(
    as({ role: "editor", on: { type: "team", id: "t" } }).give("editor", plans),
  ).toEqual({
    status: "no",
    because: "more than yours",
    actions: ["page.read", "page.publish", "page.code:read"],
  });
});

test("nothing for longer than I have it", () => {
  const guest = as({
    role: "editor",
    on: { type: "folder", id: "f" },
    until: 500,
  });

  expect(guest.give("viewer", plans, { until: 500 })).toEqual({
    status: "yes",
  });
  expect(guest.give("viewer", plans, { until: 501 })).toEqual({
    status: "no",
    because: "longer than yours",
    until: 500,
  });
  expect(guest.give("viewer", plans)).toMatchObject({
    because: "longer than yours",
  });
  expect(guest.give("viewer", plans, { until: NaN })).toMatchObject({
    because: "longer than yours",
  });
  expect(guest.give("viewer", plans, { until: new Date(500) })).toEqual({
    status: "yes",
  });
  expect(guest.give("viewer", plans, { until: new Date(501) })).toEqual({
    status: "no",
    because: "longer than yours",
    until: 500,
  });
  expect(
    as({ role: "editor", on: "everywhere", until: 100 }).give("viewer", plans),
  ).toMatchObject({ because: "more than yours" });
});

test.each([null, "", [], false, "500", new Date(NaN)])(
  "%j is no moment, and no way around the end of a role",
  (until) => {
    const guest = as({ role: "editor", on: "everywhere", until: 500 });

    const answer: unknown = Reflect.apply(guest.give, undefined, [
      "viewer",
      plans,
      { until },
    ]);

    expect(answer).toMatchObject({ because: "longer than yours" });
  },
);

test("a place that does not say where it is", () => {
  const editor = as({ role: "editor", on: "everywhere" });

  const give = (row: object): unknown =>
    Reflect.apply(editor.give, undefined, ["viewer", row]);

  expect(give({ id: "f", team: "t" })).toEqual({
    status: "unknown",
    because: "fields",
    fields: ["parent"],
  });
});

test("nobody knows what an unknown role or action gives tomorrow", () => {
  const owner = as({ role: "owner", on: "everywhere" });

  const give = (role: unknown): unknown =>
    Reflect.apply(owner.give, undefined, [role, plans]);

  expect(give("ghost")).toEqual({
    status: "no",
    because: "more than yours",
    actions: ["ghost"],
  });
  expect(give({ name: "Mine", can: ["folder.read", "folder.fly"] })).toEqual({
    status: "no",
    because: "more than yours",
    actions: ["folder.fly"],
  });
  expect(give({ name: "Mine", can: ["folder.read"] })).toEqual({
    status: "yes",
  });
});

describe("a role from above", () => {
  type Straight = string | { has: string };
  type Way = Straight | { shared: Straight };
  type Ways = { [parent: string]: Way | Way[] };

  const ROW = {
    id: "f",
    team: "t",
    teamKey: "t",
    shared: "s",
    teams: ["t", "s"],
    folders: ["a", "b"],
    parent: "b",
  };

  /** Whether an editor of `mine` may make somebody else an editor of the folder f, where a page is in the folder. */
  const ask = (
    mine: [type: string, id: string],
    folders: Ways,
    page: Ways,
    box: Ways = {},
    team: Ways = {},
  ) => {
    const all = Object.fromEntries(
      Object.entries({ folder: folders, page, box, team }).map(
        ([type, inside]) => [
          type,
          { can: ["edit"], roles: { editor: "everything" }, inside },
        ],
      ),
    );

    const plan = readResources(all).find(({ type }) => type === "folder");

    if (plan === undefined) {
      throw new Error("There is a folder.");
    }

    const [type, id] = mine;

    const answer = give({
      plan,
      plans: readResources(all),
      person: {
        who: { id: "ada" },
        held: [{ role: "editor", on: { type, id } }],
      },
      now: 0,
      role: "editor",
      on: ROW,
      until: undefined,
    });

    if (answer.status === "yes") {
      return "yes";
    }

    return answer;
  };

  const no = (...actions: string[]) => ({
    status: "no",
    because: "more than yours",
    actions,
  });

  test("works in a folder of my team, when a page also says in which team it is", () => {
    const team: Ways = { team: "team" };

    expect(ask(["team", "t"], team, { folder: "folder", team: "team" })).toBe(
      "yes",
    );
    // Another name may be about something else, such as who it is shared with.
    expect(
      ask(
        ["team", "t"],
        { team: "teamKey" },
        { folder: "folder", team: "team" },
      ),
    ).toEqual(no("page.edit"));
    expect(ask(["team", "t"], team, { folder: "folder" })).toEqual(
      no("page.edit"),
    );
    expect(
      ask(["team", "x"], team, { folder: "folder", team: "team" }),
    ).toEqual(no("folder.edit", "page.edit"));
  });

  test("not through one of several ways, because nobody shared the page as well", () => {
    const both: Ways = { team: ["team", "shared"] };

    expect(ask(["team", "s"], both, { folder: "folder", ...both })).toEqual(
      no("page.edit"),
    );
    // Neither through the first one: which of them says where it is?
    expect(ask(["team", "t"], both, { folder: "folder", ...both })).toEqual(
      no("page.edit"),
    );
    expect(
      ask(["team", "t"], { team: "team" }, { folder: "folder", ...both }),
    ).toEqual(no("page.edit"));
    // A role on the folder itself needs none of that.
    expect(ask(["folder", "f"], both, { folder: "folder", ...both })).toBe(
      "yes",
    );
  });

  test("from the team that it is in, when the rules say who it is only shared with", () => {
    const shared: Ways = { team: [{ shared: "shared" }, "team"] };
    const page: Ways = { folder: "folder", ...shared };

    expect(ask(["team", "t"], shared, page)).toBe("yes");
    expect(ask(["team", "t"], { team: "team" }, page)).toBe("yes");
    // Whoever it is shared with has the folder, and maybe not the pages in it.
    expect(ask(["team", "s"], shared, page)).toEqual(no("page.edit"));
    expect(ask(["team", "s"], shared, {})).toBe("yes");
  });

  test("not from guests alone, because nobody knows where it is", () => {
    const guests: Ways = { team: { shared: { has: "teams" } } };

    expect(ask(["team", "t"], guests, { folder: "folder", ...guests })).toEqual(
      no("page.edit"),
    );
    // A team that is a guest of a team is not in it, so a list of teams still has several at once.
    expect(
      ask(
        ["team", "s"],
        { team: { has: "teams" } },
        { folder: "folder", team: { has: "teams" } },
        {},
        guests,
      ),
    ).toEqual(no("page.edit"));
  });

  test("not on a page that is a guest in the folder, and is in another team", () => {
    expect(
      ask(
        ["team", "t"],
        { team: "team" },
        { folder: ["folder", { shared: "shared" }], team: "team" },
      ),
    ).toEqual(no("page.edit"));
  });

  test("not from a list of teams when no team is in a team, because a page in there has a list of its own", () => {
    const teams: Ways = { team: { has: "teams" } };

    expect(ask(["team", "s"], teams, { folder: "folder", ...teams })).toEqual(
      no("page.edit"),
    );
    expect(
      ask(["team", "t"], { team: "team" }, { folder: "folder", ...teams }),
    ).toEqual(no("page.edit"));
    // Nor when a page is in several folders at once, and no folder is in a folder.
    expect(
      ask(
        ["team", "t"],
        { team: "team" },
        { folder: { has: "folders" }, team: "team" },
      ),
    ).toEqual(no("page.edit"));
  });

  test("from a list of teams when a team can be in a team, because then it has all that is around", () => {
    const teams: Ways = { team: { has: "teams" } };

    expect(
      ask(["team", "s"], teams, { folder: "folder", ...teams }, {}, teams),
    ).toBe("yes");
    expect(
      ask(
        ["team", "t"],
        { team: "team" },
        { folder: "folder", ...teams },
        {},
        teams,
      ),
    ).toBe("yes");
  });

  test("not on what is only shared with the folder, and is in another team", () => {
    expect(
      ask(
        ["team", "t"],
        { team: "team" },
        {
          folder: ["folder", "shared"],
          team: "team",
        },
      ),
    ).toEqual(no("page.edit"));
  });

  test("not when only one of several teams is written on a page", () => {
    expect(
      ask(
        ["team", "s"],
        { team: { has: "teams" } },
        { folder: "folder", team: "team" },
      ),
    ).toEqual(no("page.edit"));
  });

  test("two folders above, when everything has the list of all of them", () => {
    const nested: Ways = { folder: { has: "folders" } };

    expect(ask(["folder", "a"], nested, nested)).toBe("yes");
    expect(ask(["folder", "a"], nested, { folder: "folder" })).toEqual(
      no("page.edit"),
    );
    expect(ask(["folder", "b"], { folder: "parent" }, nested)).toEqual(
      no("folder.edit"),
    );
  });

  test("not in a team, when a folder can be in it that is not in mine", () => {
    // f is in the page b, and a page can be in a folder.
    expect(
      ask(
        ["page", "b"],
        { page: "parent" },
        { folder: "folder", page: "parent" },
      ),
    ).toEqual(no("page.edit"));
    expect(
      ask(["page", "b"], { page: "parent" }, { folder: "folder" }),
    ).toEqual(no("page.edit"));
    // The same in two steps: a page in a box, and the box in a folder.
    expect(
      ask(
        ["page", "b"],
        { page: "parent" },
        { box: "box" },
        { folder: "folder", page: "parent" },
      ),
    ).toEqual(no("box.edit"));
  });
});
