// @vitest-environment jsdom
import { Grant, GrantError } from "@priemskiyyy/grant";
import type { HeldOf } from "@priemskiyyy/grant";
import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { StrictMode, startTransition, useState } from "react";
import { Can } from "src/context/Can";
import { GrantProvider } from "src/context/GrantProvider";
import { useGrant } from "src/hooks/useGrant";
import { useGrantStatus } from "src/hooks/useGrantStatus";
import { useRights } from "src/hooks/useRights";
import { createOffice } from "src/stories/createOffice.fixture";
import { createFolder, resources } from "src/stories/office.fixture";
import { afterEach, describe, expect, test, vi } from "vitest";

afterEach(cleanup);

type Role = HeldOf<typeof resources>;

const viewer = { role: "viewer", on: "everywhere" } satisfies Role;
const editor = { role: "editor", on: "everywhere" } satisfies Role;
const read = (node: { textContent: string | null }) => node.textContent;

describe("a long list", () => {
  test("a right for one row draws this row and no other", async () => {
    const { become, wrapper } = createOffice();
    const drawn: string[] = [];

    const Row = ({ id }: { id: string }) => {
      const { status } = useRights(({ folder }) =>
        folder.rename(createFolder(id)),
      );

      drawn.push(`${id} ${status}`);

      return <p>{status}</p>;
    };

    const ids = Array.from({ length: 200 }, (_, index) => `f${index}`);

    await become(viewer);
    render(
      ids.map((id) => <Row key={id} id={id} />),
      { wrapper },
    );
    drawn.splice(0);

    await act(() =>
      become(viewer, { role: "editor", on: { type: "folder", id: "f7" } }),
    );

    expect(drawn).toEqual(["f7 yes"]);

    await act(() =>
      become(viewer, { role: "editor", on: { type: "folder", id: "f7" } }),
    );

    expect(drawn).toEqual(["f7 yes"]);
  });

  test("asks in a loop with everything in its hands", async () => {
    const { become, wrapper } = createOffice();

    const List = () => {
      const { folder } = useRights();

      return ["f1", "f2", "f3"].filter(
        (id) => folder.read(createFolder(id)).status === "yes",
      );
    };

    await become({ role: "editor", on: { type: "folder", id: "f1" } });

    const { container } = render(<List />, { wrapper });

    expect(read(container)).toBe("f1");

    await act(() => become(viewer));

    expect(read(container)).toBe("f1f2f3");
  });
});

describe("an answer on the screen", () => {
  test("follows the row and the rights, without a reload", async () => {
    const { become, wrapper } = createOffice();

    const Button = ({ id }: { id: string }) => (
      <Can right={({ folder }) => folder.rename(createFolder(id))}>
        {({ status }) => (
          <button disabled={status !== "yes"}>{`${id} ${status}`}</button>
        )}
      </Can>
    );

    await become({ role: "editor", on: { type: "folder", id: "f1" } });

    const { rerender } = render(<Button id="f1" />, {
      wrapper: ({ children }) => (
        <StrictMode>{wrapper({ children })}</StrictMode>
      ),
    });

    const button = screen.getByRole("button");

    expect(read(button)).toBe("f1 yes");

    rerender(<Button id="f2" />);

    expect(read(button)).toBe("f2 no");

    rerender(<Button id="f1" />);

    expect(read(button)).toBe("f1 yes");

    await act(() => become());

    expect(read(button)).toBe("f1 no");
    expect(button).toHaveProperty("disabled", true);
  });

  test("is the same object while it says the same, also with another function", async () => {
    const { become, wrapper } = createOffice();

    await become(viewer);

    const { result, rerender } = renderHook(
      () => useRights(({ folder }) => folder.rename(createFolder("f1"))),
      { wrapper },
    );

    const { current } = result;

    rerender();
    await act(() => become(viewer, viewer));

    expect(result.current).toEqual({
      status: "no",
      because: "role",
      needs: ["editor"],
    });
    expect(result.current).toBe(current);
  });

  test("can be something that nobody can compare", async () => {
    const { become, wrapper } = createOffice();

    await become({ role: "editor", on: { type: "folder", id: "f1" } });

    const { result } = renderHook(
      () =>
        useRights(
          ({ folder }) =>
            new Set(
              ["f1", "f2"].filter(
                (id) => folder.rename(createFolder(id)).status === "yes",
              ),
            ),
        ),
      { wrapper },
    );

    expect([...result.current]).toEqual(["f1"]);

    await act(() =>
      become({ role: "editor", on: { type: "folder", id: "f2" } }),
    );

    expect([...result.current]).toEqual(["f2"]);
  });

  test("goes away by itself when the role ends", async () => {
    vi.useFakeTimers({ now: 0 });

    const { become, wrapper } = createOffice();

    await become({ ...editor, until: 1_000 });

    const { result } = renderHook(
      () => useRights(({ folder }) => folder.rename(createFolder("f1")).status),
      { wrapper },
    );

    expect(result.current).toBe("yes");

    await act(() => vi.advanceTimersByTimeAsync(1_000));
    vi.useRealTimers();

    expect(result.current).toBe("no");
  });

  test("is the same everywhere when it changes in the middle of a transition", async () => {
    const { become, wrapper } = createOffice();
    const pictures = new Set<string>();

    let open = () => {};

    const Slow = ({ id }: { id: string }) => {
      const end = performance.now() + 2;

      while (performance.now() < end) {
        // A row that takes its time, so that React stops between two of them.
      }

      const { status } = useRights(({ folder }) =>
        folder.rename(createFolder(id)),
      );

      return <p>{status}</p>;
    };

    const List = () => {
      const [length, setLength] = useState(1);

      open = () => {
        startTransition(() => {
          setLength(40);
        });
      };

      return Array.from({ length }, (_, index) => (
        <Slow key={index} id={`f${index}`} />
      ));
    };

    await become(viewer);

    const { container } = render(<List />, { wrapper });

    const look = () => {
      const words = screen.getAllByRole("paragraph").map(read);

      pictures.add([...new Set(words)].join(" and "));
    };

    const observer = new MutationObserver(look);

    observer.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    // Not in `act`, because that would draw everything in one go.
    Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", false);
    open();
    await new Promise((resolve) => setTimeout(resolve, 15));
    await become(editor);
    await expect.poll(() => screen.getAllByRole("paragraph")).toHaveLength(40);
    Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
    observer.disconnect();
    look();

    expect([...pictures].filter((words) => words.includes(" and "))).toEqual(
      [],
    );
    expect(read(container)).toBe("yes".repeat(40));
  });
});

test("after an await the Grant knows more than what the hook gave", async () => {
  const { become, wrapper } = createOffice();

  await become(editor);

  const { result } = renderHook(
    () => ({ rights: useRights(), grant: useGrant() }),
    { wrapper },
  );

  const { rights, grant } = result.current;

  await act(() => become());

  expect(rights.folder.rename(createFolder("f1")).status).toBe("yes");
  expect(grant.rights.get().folder.rename(createFolder("f1")).status).toBe(
    "no",
  );
});

test("the status says how the loading goes", async () => {
  const { become, fail, forget, wrapper } = createOffice();
  const { result } = renderHook(useGrantStatus, { wrapper });

  expect(result.current).toEqual({ status: "idle" });

  await act(() => become(viewer));

  expect(result.current).toEqual({ status: "ready" });

  await act(fail);

  expect(result.current).toMatchObject({ status: "failed", hasRights: true });

  act(forget);

  expect(result.current).toEqual({ status: "idle" });
});

describe("a provider", () => {
  const Answer = () => (
    <p>{useRights(({ folder }) => folder.rename(createFolder("f1")).status)}</p>
  );

  test("inside another one shows its part as somebody else sees it", async () => {
    const mine = createOffice();
    const theirs = createOffice();

    await mine.become(editor);
    await theirs.become(viewer);

    const { container } = render(
      <GrantProvider grant={mine.grant}>
        <Answer />
        <GrantProvider grant={theirs.grant}>
          <Answer />
        </GrantProvider>
      </GrantProvider>,
    );

    expect(read(container)).toBe("yesno");
  });

  test("that gets another Grant shows what that one says", async () => {
    const mine = createOffice();
    const theirs = createOffice();

    await mine.become(editor);
    await theirs.become(viewer);

    const { container, rerender } = render(
      <GrantProvider grant={mine.grant}>
        <Answer />
      </GrantProvider>,
    );

    rerender(
      <GrantProvider grant={theirs.grant}>
        <Answer />
      </GrantProvider>,
    );

    expect(read(container)).toBe("no");
  });

  test("that is missing is named, together with whoever looked for it", () => {
    vi.spyOn(console, "error").mockReturnValue();

    const grant = new Grant({ resources });

    expect(() => renderHook(() => useRights())).toThrow(GrantError);
    expect(() => renderHook(() => useRights())).toThrow(
      "Grant: useRights() needs a <GrantProvider grant={grant}> above it.",
    );
    expect(() => renderHook(useGrant)).toThrow("useGrant() needs");
    expect(() => renderHook(useGrantStatus)).toThrow("useGrantStatus() needs");
    expect(() =>
      render(
        <GrantProvider grant={grant}>
          <Answer />
        </GrantProvider>,
      ),
    ).not.toThrow();
  });
});
