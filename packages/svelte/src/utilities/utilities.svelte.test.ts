import { GrantError } from "@priemskiyyy/grant";
import type { Grant, HeldOf } from "@priemskiyyy/grant";
import { render } from "@testing-library/svelte";
import { flushSync, onMount } from "svelte";
import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { createOffice } from "../stories/createOffice.fixture.js";
import { drawn } from "../stories/drawn.fixture.js";
import Harness from "../stories/Harness.fixture.svelte";
import Keeper from "../stories/Keeper.fixture.svelte";
import List from "../stories/List.fixture.svelte";
import Nested from "../stories/Nested.fixture.svelte";
import { createFolder } from "../stories/office.fixture.js";
import type { resources } from "../stories/office.fixture.js";
import { useGrant } from "./useGrant.js";
import { useGrantStatus } from "./useGrantStatus.js";
import { useRights } from "./useRights.js";

type Role = HeldOf<typeof resources>;

const viewer = { role: "viewer", on: "everywhere" } satisfies Role;
const editor = { role: "editor", on: "everywhere" } satisfies Role;

const onFolder = (id: string): Role => ({
  role: "editor",
  on: { type: "folder", id },
});

/** Hands out what a utility gives, from a component that is on the screen. */
const show = <Found>(grant: Grant<typeof resources>, run: () => Found) => {
  const kept: Found[] = [];

  render(Harness, {
    props: {
      grant,
      run: () => {
        kept.push(run());
      },
    },
  });

  const [found] = kept;

  if (found === undefined) {
    throw new Error("The component was not drawn.");
  }

  return found;
};

/** Follows something as a component would. */
const follow = (run: () => void) => {
  const stop = $effect.root(() => {
    $effect(run);
  });

  flushSync();
  onTestFinished(stop);

  return stop;
};

beforeEach(() => {
  drawn.splice(0);
});

describe("a long list", () => {
  test("a right for one row draws this row and no other", async () => {
    const { grant, become } = createOffice();
    const ids = Array.from({ length: 200 }, (_, index) => `f${index}`);

    await become(viewer);
    render(List, { props: { grant, ids } });
    drawn.splice(0);
    await become(viewer, onFolder("f7"));
    flushSync();

    expect(drawn).toEqual(["f7 yes"]);

    await become(viewer, onFolder("f7"));
    flushSync();

    expect(drawn).toEqual(["f7 yes"]);
  });

  test("asks in a loop with everything in its hands", async () => {
    const { grant, become } = createOffice();
    const rights = show(grant, () => useRights());
    const seen: string[][] = [];

    await become(onFolder("f1"));
    follow(() => {
      seen.push(
        ["f1", "f2", "f3"].filter(
          (id) => rights.current.folder.read(createFolder(id)).status === "yes",
        ),
      );
    });
    await become(viewer);
    flushSync();

    expect(seen).toEqual([["f1"], ["f1", "f2", "f3"]]);
  });
});

describe("an answer on the screen", () => {
  test("follows the row and the rights, without a reload", async () => {
    const { grant, become } = createOffice();
    let id = $state("f1");

    await become(onFolder("f1"));

    const decision = show(grant, () =>
      useRights(({ folder }) => folder.rename(createFolder(id))),
    );

    const seen: string[] = [];

    follow(() => {
      seen.push(decision.current.status);
    });

    id = "f2";
    flushSync();
    id = "f1";
    flushSync();
    await become();
    flushSync();

    expect(seen).toEqual(["yes", "no", "yes", "no"]);
  });

  test("is the same object while it says the same, and then nobody is told", async () => {
    const { grant, become } = createOffice();

    await become(viewer);

    const decision = show(grant, () =>
      useRights(({ folder }) => folder.rename(createFolder("f1"))),
    );

    const before = decision.current;

    await become(viewer, viewer);

    expect(decision.current).toBe(before);
    expect(before).toEqual({
      status: "no",
      because: "role",
      needs: ["editor"],
    });

    await become(editor);

    expect(decision.current).toEqual({ status: "yes" });
  });

  test("is right in a click, although nothing on the screen reads it", async () => {
    const { grant, become } = createOffice();

    await become(editor);

    const decision = show(grant, () =>
      useRights(({ folder }) => folder.rename(createFolder("f1")).status),
    );

    expect(decision.current).toBe("yes");

    await become();

    expect(decision.current).toBe("no");
  });

  test("goes away by itself when the role ends", async () => {
    vi.useFakeTimers({ now: 0 });

    const { grant, become } = createOffice();

    await become({ ...editor, until: 1_000 });
    render(List, { props: { grant, ids: ["f1"] } });
    await vi.advanceTimersByTimeAsync(1_000);
    vi.useRealTimers();
    flushSync();

    expect(drawn).toEqual(["f1 unknown", "f1 yes", "f1 no"]);
  });
});

test("whoever leaves the screen listens no more", async () => {
  const { grant, become } = createOffice();
  const stops: (() => void)[] = [];
  const { subscribe } = grant.rights;

  vi.spyOn(grant.rights, "subscribe").mockImplementation((listener) => {
    const stop = vi.fn(subscribe(listener));

    stops.push(stop);

    return stop;
  });
  await become(editor);

  const { unmount } = render(List, { props: { grant, ids: ["f1"] } });

  expect(stops).toHaveLength(1);
  unmount();
  await expect
    .poll(() => vi.mocked(stops[0] ?? vi.fn()).mock.calls)
    .toEqual([[]]);
});

test("after an await the Grant knows more than what was read before", async () => {
  const { grant, become } = createOffice();

  await become(editor);

  const found = show(grant, () => ({
    rights: useRights(),
    grant: useGrant(),
  }));

  const before = found.rights.current;

  await become();

  expect(before.folder.rename(createFolder("f1")).status).toBe("yes");
  expect(
    found.grant.current.rights.get().folder.rename(createFolder("f1")).status,
  ).toBe("no");
});

test("whoever loads something when the page is there hears the newest answer, also on the first page", async () => {
  const { grant, become } = createOffice();
  const heard: string[] = [];

  const run = () => {
    const status = useGrantStatus();
    const rename = useRights(({ folder }) => folder.rename(createFolder("f1")));

    onMount(() => {
      heard.push(`${rename.current.status}, ${status.current.status}`);
    });
  };

  await become(editor);
  render(Harness, { props: { grant, run } });

  expect(heard).toEqual(["yes, ready"]);
});

test("the status says how the loading goes", async () => {
  const { grant, become, fail, forget } = createOffice();
  const status = show(grant, useGrantStatus);
  const seen: unknown[] = [];

  follow(() => {
    seen.push(status.current);
  });
  await become(viewer);
  flushSync();
  await fail();
  flushSync();
  forget();
  flushSync();

  expect(seen).toMatchObject([
    { status: "idle" },
    { status: "loading" },
    { status: "ready" },
    { status: "loading" },
    { status: "failed", hasRights: true },
    { status: "idle" },
  ]);
});

describe("a provider", () => {
  test("inside another one shows its part as somebody else sees it", async () => {
    const mine = createOffice();
    const theirs = createOffice();

    await mine.become(editor);
    await theirs.become(viewer);

    const { container } = render(Nested, {
      props: { grant: mine.grant, inner: theirs.grant },
    });

    flushSync();

    expect(container.textContent).toMatch(/^f1 yes\s*f1 no$/);
  });

  test("that gets another Grant shows what that one says, and hears no more of the one before", async () => {
    const mine = createOffice();
    const theirs = createOffice();
    const ids = ["f1"];

    await mine.become(editor);
    await theirs.become(viewer);

    const { container, rerender } = render(List, {
      props: { grant: mine.grant, ids },
    });

    flushSync();

    expect(container.textContent).toBe("f1 yes");

    await rerender({ grant: theirs.grant, ids });

    expect(container.textContent).toBe("f1 no");

    await theirs.become(editor);
    await mine.become();
    flushSync();

    expect(container.textContent).toBe("f1 yes");
  });

  test("that is missing is named, together with whoever looked for it", () => {
    const draw = (run: () => void) => () => render(Keeper, { props: { run } });

    expect(draw(useRights)).toThrow(GrantError);
    expect(draw(useRights)).toThrow(
      "Grant: useRights() needs a <GrantProvider {grant}> above it, and is asked while a component is made.",
    );
    expect(draw(useGrant)).toThrow("useGrant() needs");
    expect(draw(useGrantStatus)).toThrow("useGrantStatus() needs");
  });
});
