// @vitest-environment jsdom
import { createRecorder } from "src/createRecorder";
import { mountDevtools } from "src/dom/mountDevtools";
import type { HeldOf } from "@priemskiyyy/grant";
import {
  createOffice,
  LOCKED,
  MINE,
  type resources,
} from "src/stories/createOffice.fixture";
import { within } from "@testing-library/dom";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const stops: (() => void)[] = [];

/** What is on the page, inside of the shadow that keeps the styles apart. */
const look = () => {
  const shadow = document.body.lastElementChild?.shadowRoot;
  const inside = document.createElement("div");

  if (shadow === null || shadow === undefined) {
    throw new Error("Nothing is mounted.");
  }

  inside.append(...shadow.children);
  shadow.append(inside);

  const queries = within(inside);

  return () => {
    // jsdom remembers the styles inside of a shadow until something outside of it changes.
    document.body.append("");

    return queries;
  };
};

const createPage = async () => {
  const office = createOffice();

  await office.grant.start({ who: "ada" });
  stops.push(mountDevtools({ recorder: office.recorder }));

  const page = look();

  return {
    ...office,
    page,
    press: async (name: string) => {
      page().getByRole("button", { name }).click();
      await office.settle();
    },
    rows: (label: string) =>
      within(page().getByRole("list", { name: label }))
        .queryAllByRole("listitem")
        .map((row) =>
          [...row.children].map(({ textContent }) => textContent).join(" | "),
        ),
  };
};

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  for (const stop of stops.splice(0)) {
    stop();
  }

  vi.restoreAllMocks();
});

describe("the panel", () => {
  test("shows the last answers with their reasons, and finds one", async () => {
    const { grant, page, press, rows, settle } = await createPage();

    await press("Grant");
    expect(page().queryByText(/^No answer looks like this/)).not.toBeNull();

    grant.rights.get().folder.read(MINE);
    grant.rights.get().folder.delete(LOCKED);
    await settle();
    expect(rows("Answers")).toEqual([
      "10:00:00.000Z | folder.delete f2 | no, never locked",
      "10:00:00.000Z | folder.read f1 | yes",
    ]);

    const find = page().getByRole("searchbox", { name: "Find an answer" });

    if (find instanceof HTMLInputElement) {
      find.value = "Delete never";
      find.dispatchEvent(new Event("input"));
    }

    expect(rows("Answers")).toEqual([
      "10:00:00.000Z | folder.delete f2 | no, never locked",
    ]);
  });

  test("shows what this person has, and what changed", async () => {
    const { page, press, rows, give, settle } = await createPage();

    await press("Grant");
    await press("Roles");
    expect(rows("Roles")).toEqual(["editor everywhere"]);
    expect(page().queryByRole("list", { name: "Answers" })).toBeNull();

    give({ role: "ghost", on: "everywhere" });
    await settle();
    expect(rows("Roles")).toEqual([
      "ghost everywhere, the code does not know ghost",
    ]);

    await press("Changes");
    expect(rows("Changes")).toEqual([
      "10:00:00.000Z | given: ghost everywhere",
      "10:00:00.000Z | taken: editor everywhere",
      "10:00:00.000Z | given: editor everywhere",
      "10:00:00.000Z | ada is here",
    ]);

    await press("Clear");
    expect(rows("Changes")).toEqual([]);
  });

  test("loads again, and says what went wrong", async () => {
    const { page, press, server } = await createPage();

    await press("Grant");
    expect(page().queryByText("ada, revision 2, ready")).not.toBeNull();

    server.fail(new Error("503"));
    await press("Load again");
    expect(
      page().queryByText("ada, revision 2, failed, try 1: 503"),
    ).not.toBeNull();
    expect(server.asked).toEqual(["ada", "ada"]);
  });

  test("closes with Escape, and is open again after a reload", async () => {
    const { page, press, recorder, settle } = await createPage();

    expect(page().queryByRole("region")).toBeNull();
    await press("Grant");
    stops.push(mountDevtools({ recorder }));

    const again = look();
    const panel = again().getByRole("region", { name: "Grant devtools" });

    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    expect(again().queryByRole("region")).toBe(panel);
    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    expect(again().queryByRole("region")).toBeNull();
    expect(again().queryByRole("button", { name: "Grant" })).not.toBeNull();
  });

  test("works in a browser that remembers nothing", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("The operation is insecure.");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("The operation is insecure.");
    });

    const { page, press } = await createPage();

    await press("Grant");
    expect(page().queryByRole("region")).not.toBeNull();
  });

  test("draws nothing while it is closed, and is gone after stop", async () => {
    const { grant, page, settle } = await createPage();

    grant.rights.get().folder.read(MINE);
    await settle();
    expect(page().queryAllByRole("listitem", { hidden: true })).toEqual([]);

    for (const stop of stops.splice(0)) {
      stop();
    }

    expect(document.body.children).toHaveLength(0);
  });
});

describe("see it as somebody else", () => {
  test("changes the screen and says so, also while it is closed", async () => {
    const { grant, page, press } = await createPage();

    await press("Grant");
    expect(page().queryByRole("status")).toBeNull();

    const as = within(page().getByRole("group", { name: "See the screen as" }));

    expect(as.getAllByRole("button").map((one) => one.textContent)).toEqual([
      "myself",
      "nobody",
      "viewer",
      "editor",
    ]);
    expect(as.getByRole("button", { pressed: true }).textContent).toBe(
      "myself",
    );

    await press("viewer");
    expect(as.getByRole("button", { pressed: true }).textContent).toBe(
      "viewer",
    );
    expect(page().getByRole("status").textContent).toBe(
      "The screen pretends: viewer everywhere. Only this screen changed. The server knows who you are, and still says no to what you may not do.",
    );
    expect(grant.rights.get().folder.delete(MINE).status).toBe("no");

    await press("Close");
    await press("Grant, as viewer everywhere");
    await press("nobody");
    expect(as.getByRole("button", { pressed: true }).textContent).toBe(
      "nobody",
    );
    expect(grant.rights.get().folder.read(MINE).status).toBe("no");

    await press("myself");
    expect(page().queryByRole("status")).toBeNull();
    expect(grant.rights.get().folder.delete(MINE).status).toBe("yes");
  });

  test.each<{
    name: string;
    roles: HeldOf<typeof resources>[];
    text: string;
  }>([
    {
      name: "a role in one place",
      roles: [{ role: "viewer", on: { type: "folder", id: "f1" } }],
      text: "viewer on folder f1",
    },
    {
      name: "a second role",
      roles: [
        { role: "viewer", on: "everywhere" },
        { role: "editor", on: { type: "folder", id: "f1" } },
      ],
      text: "viewer everywhere, editor on folder f1",
    },
  ])(
    "$name comes from your code, and no button is pressed",
    async ({ roles, text }) => {
      const { page, preview, press, settle } = await createPage();

      await press("Grant");
      preview.see(...roles);
      await settle();

      const as = within(
        page().getByRole("group", { name: "See the screen as" }),
      );

      expect(as.queryByRole("button", { pressed: true })).toBeNull();
      expect(page().getByRole("status").textContent).toContain(text);
    },
  );

  test("a guest has nothing to load, so there are no buttons", async () => {
    const { grant, page, press, settle } = await createPage();

    await press("Grant");
    await grant.start({ who: null });
    await settle();

    expect(
      page().queryByRole("group", { name: "See the screen as" }),
    ).toBeNull();
    expect(page().getByText("a guest, revision none, ready")).not.toBeNull();
  });

  test("without a preview there are no buttons either", async () => {
    const { grant, settle } = createOffice();

    await grant.start({ who: "ada" });
    stops.push(mountDevtools({ recorder: createRecorder({ grant }) }));

    const page = look();

    page().getByRole("button", { name: "Grant" }).click();
    await settle();

    expect(page().queryByRole("region")).not.toBeNull();
    expect(
      page().queryByRole("group", { name: "See the screen as" }),
    ).toBeNull();
  });
});
