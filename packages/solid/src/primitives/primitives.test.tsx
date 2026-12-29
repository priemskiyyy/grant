import { Grant, GrantError } from "@priemskiyyy/grant";
import type { HeldOf } from "@priemskiyyy/grant";
import { cleanup, render, renderHook } from "@solidjs/testing-library";
import {
  createEffect,
  createRenderEffect,
  createResource,
  createSignal,
  For,
  Show,
  startTransition,
  Suspense,
} from "solid-js";
import { GrantProvider } from "src/context/GrantProvider";
import { useGrant } from "src/primitives/useGrant";
import { useGrantStatus } from "src/primitives/useGrantStatus";
import { useRights } from "src/primitives/useRights";
import { createOffice } from "src/stories/createOffice.fixture";
import { createFolder, resources } from "src/stories/office.fixture";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";

afterEach(cleanup);

type Role = HeldOf<typeof resources>;

const viewer = { role: "viewer", on: "everywhere" } satisfies Role;
const editor = { role: "editor", on: "everywhere" } satisfies Role;

const onFolder = (id: string): Role => ({
  role: "editor",
  on: { type: "folder", id },
});

describe("a long list", () => {
  test("a right for one row draws this row and no other", async () => {
    const { become, wrapper } = createOffice();
    const drawn: string[] = [];

    const Row = (props: { id: string }) => {
      const decision = useRights(({ folder }) =>
        folder.rename(createFolder(props.id)),
      );

      const line = () => {
        drawn.push(`${props.id} ${decision().status}`);

        return decision().status;
      };

      return <p>{line()}</p>;
    };

    const ids = Array.from({ length: 200 }, (_, index) => `f${index}`);

    await become(viewer);
    render(() => <For each={ids}>{(id) => <Row id={id} />}</For>, { wrapper });
    drawn.splice(0);
    await become(viewer, onFolder("f7"));

    expect(drawn).toEqual(["f7 yes"]);

    await become(viewer, onFolder("f7"));

    expect(drawn).toEqual(["f7 yes"]);
  });

  test("asks in a loop with everything in its hands", async () => {
    const { become, wrapper } = createOffice();

    const List = () => {
      const rights = useRights();

      return (
        <For
          each={["f1", "f2", "f3"].filter(
            (id) => rights().folder.read(createFolder(id)).status === "yes",
          )}
        >
          {(id) => <span>{id}</span>}
        </For>
      );
    };

    await become(onFolder("f1"));

    const { container } = render(() => <List />, { wrapper });

    expect(container.textContent).toBe("f1");

    await become(viewer);

    expect(container.textContent).toBe("f1f2f3");
  });
});

test("nobody asks again when only the status is another one, and the other way round", async () => {
  vi.useFakeTimers({ now: 0 });

  const { grant, become, wrapper } = createOffice();
  const select = vi.fn<() => void>();
  const told = vi.fn<(status: string) => void>();

  await become({ ...editor, until: 1_000 });
  renderHook(
    () => {
      const status = useGrantStatus();

      useRights(select);
      createEffect(() => told(status().status));
    },
    { wrapper },
  );
  await grant.refresh();

  expect(select).toHaveBeenCalledOnce();
  expect(told.mock.calls).toEqual([["ready"], ["loading"], ["ready"]]);

  await vi.advanceTimersByTimeAsync(1_000);
  vi.useRealTimers();

  expect(select).toHaveBeenCalledTimes(2);
  expect(told).toHaveBeenCalledTimes(3);
});

describe("an answer on the screen", () => {
  test("follows the row and the rights, without a reload", async () => {
    const { become, wrapper } = createOffice();
    const [id, setId] = createSignal("f1");

    await become(onFolder("f1"));

    const { result } = renderHook(
      () => useRights(({ folder }) => folder.rename(createFolder(id()))),
      { wrapper },
    );

    expect(result().status).toBe("yes");

    setId("f2");

    expect(result().status).toBe("no");

    setId("f1");
    await become();

    expect(result().status).toBe("no");
  });

  test("is the same object while it says the same, and then nobody is told", async () => {
    const { become, wrapper } = createOffice();
    const told = vi.fn<(decision: unknown) => void>();

    await become(viewer);
    renderHook(
      () => {
        const decision = useRights(({ folder }) =>
          folder.rename(createFolder("f1")),
        );

        createEffect(() => told(decision()));
      },
      { wrapper },
    );
    await become(viewer, viewer);

    expect(told.mock.calls).toEqual([
      [{ status: "no", because: "role", needs: ["editor"] }],
    ]);

    await become(editor);

    expect(told).toHaveBeenCalledTimes(2);
  });

  test("goes away by itself when the role ends", async () => {
    vi.useFakeTimers({ now: 0 });

    const { become, wrapper } = createOffice();

    await become({ ...editor, until: 1_000 });

    const { result } = renderHook(
      () => useRights(({ folder }) => folder.rename(createFolder("f1")).status),
      { wrapper },
    );

    expect(result()).toBe("yes");

    await vi.advanceTimersByTimeAsync(1_000);
    vi.useRealTimers();

    expect(result()).toBe("no");
  });
});

test("whoever leaves the screen listens no more", async () => {
  const { grant, become, wrapper } = createOffice();
  const stops: (() => void)[] = [];

  for (const told of [grant.rights, grant.status]) {
    const { subscribe } = told;

    vi.spyOn(told, "subscribe").mockImplementation((listener) => {
      const stop = vi.fn(subscribe(listener));

      stops.push(stop);

      return stop;
    });
  }

  await become(editor);
  renderHook(() => useRights(), { wrapper }).cleanup();

  expect(stops).toHaveLength(2);

  for (const stop of stops) {
    expect(stop).toHaveBeenCalledOnce();
  }
});

test("after an await the Grant knows more than what was read before", async () => {
  const { become, wrapper } = createOffice();

  await become(editor);

  const { result } = renderHook(
    () => ({ rights: useRights(), grant: useGrant() }),
    { wrapper },
  );

  const before = result.rights();

  await become();

  expect(before.folder.rename(createFolder("f1")).status).toBe("yes");
  expect(
    result.grant().rights.get().folder.rename(createFolder("f1")).status,
  ).toBe("no");
});

test("the status says how the loading goes", async () => {
  const { become, fail, forget, wrapper } = createOffice();
  const { result } = renderHook(useGrantStatus, { wrapper });

  expect(result()).toEqual({ status: "idle" });

  await become(viewer);

  expect(result()).toEqual({ status: "ready" });

  await fail();

  expect(result()).toMatchObject({ status: "failed", hasRights: true });

  forget();

  expect(result()).toEqual({ status: "idle" });
});

test("rights and status are of one moment, so that no guard sends away somebody who may stay", async () => {
  const { become, wrapper } = createOffice();
  const seen: string[] = [];

  const Guard = () => {
    const status = useGrantStatus();

    const read = useRights(
      ({ folder }) => folder.read(createFolder("f1")).status,
    );

    createEffect(() => {
      seen.push(`${status().status} ${read()}`);
    });

    return null;
  };

  render(() => <Guard />, { wrapper });
  await become(viewer);

  expect(seen).not.toContain("ready unknown");
  expect(seen.at(-1)).toBe("ready yes");

  await become();

  expect(seen).not.toContain("ready unknown");
  expect(seen.at(-1)).toBe("ready no");
});

test("a part that comes on the screen in the middle of a change is of the same moment as the rest", async () => {
  const { grant, become, wrapper } = createOffice();
  const [isOpen, setIsOpen] = createSignal(false);
  const seen: string[] = [];

  // It listens before the provider does, and so it hears of everything first.
  onTestFinished(
    grant.status.subscribe(() => {
      setIsOpen(grant.status.get().status === "ready");
    }),
  );

  const Late = (props: { read: string }) => {
    const status = useGrantStatus();

    createRenderEffect(() => {
      seen.push(`${status().status} ${props.read}`);
    });

    return null;
  };

  const Page = () => {
    const read = useRights(
      ({ folder }) => folder.read(createFolder("f1")).status,
    );

    return (
      <Show when={isOpen()}>
        <Late read={read()} />
      </Show>
    );
  };

  render(() => <Page />, { wrapper });
  await become(viewer);

  expect(seen).not.toContain("ready unknown");
  expect(seen.at(-1)).toBe("ready yes");
});

describe("a provider", () => {
  const Answer = () => {
    const status = useRights(
      ({ folder }) => folder.rename(createFolder("f1")).status,
    );

    return <p>{status()}</p>;
  };

  test("inside another one shows its part as somebody else sees it", async () => {
    const mine = createOffice();
    const theirs = createOffice();

    await mine.become(editor);
    await theirs.become(viewer);

    const { container } = render(() => (
      <GrantProvider grant={mine.grant}>
        <Answer />
        <GrantProvider grant={theirs.grant}>
          <Answer />
        </GrantProvider>
      </GrantProvider>
    ));

    expect(container.textContent).toBe("yesno");
  });

  test("that gets another Grant shows what that one says, and hears no more of the one before", async () => {
    const mine = createOffice();
    const theirs = createOffice();
    const [grant, setGrant] = createSignal(mine.grant);

    await mine.become(editor);
    await theirs.become(viewer);

    const { container } = render(() => (
      <GrantProvider grant={grant()}>
        <Answer />
      </GrantProvider>
    ));

    expect(container.textContent).toBe("yes");

    setGrant(theirs.grant);

    expect(container.textContent).toBe("no");

    await theirs.become(editor);
    await mine.become();

    expect(container.textContent).toBe("yes");
  });

  test("that gets another Grant in a transition still hears the one that is on the screen", async () => {
    const mine = createOffice();
    const theirs = createOffice();
    const [grant, setGrant] = createSignal(mine.grant);

    let arrive = () => {};

    const theirData = new Promise<void>((resolve) => {
      arrive = resolve;
    });

    const Slow = () => {
      const [text] = createResource(grant, async (one) => {
        if (one === theirs.grant) {
          await theirData;
        }

        return "drawn";
      });

      const decision = useRights(
        ({ folder }) => folder.rename(createFolder("f1")).status,
      );

      return (
        <p>
          {text()} {decision()}
        </p>
      );
    };

    await mine.become(editor);
    await theirs.become(editor);

    const { container } = render(() => (
      <GrantProvider grant={grant()}>
        <Suspense>
          <Slow />
        </Suspense>
      </GrantProvider>
    ));

    await expect.poll(() => container.textContent).toBe("drawn yes");

    const change = startTransition(() => setGrant(theirs.grant));

    // The next one is not on the screen yet, and this one lost the role.
    await mine.become();

    expect(container.textContent).toBe("drawn no");

    await mine.become(editor);

    expect(container.textContent).toBe("drawn yes");

    // Nobody listens to this one yet, and it changes as well.
    await theirs.become(viewer);
    arrive();
    await change;

    expect(container.textContent).toBe("drawn no");

    await theirs.become(editor);

    expect(container.textContent).toBe("drawn yes");
  });

  test("that is missing is named, together with whoever looked for it", () => {
    expect(() => renderHook(() => useRights())).toThrow(GrantError);
    expect(() => renderHook(() => useRights())).toThrow(
      "Grant: useRights() needs a <GrantProvider grant={grant}> above it, and is asked while a component is made.",
    );
    expect(() => renderHook(useGrant)).toThrow("useGrant() needs");
    expect(() => renderHook(useGrantStatus)).toThrow("useGrantStatus() needs");
    expect(() =>
      render(() => (
        <GrantProvider grant={new Grant({ resources })}>
          <Answer />
        </GrantProvider>
      )),
    ).not.toThrow();
  });
});
