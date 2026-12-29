import { lazy } from "solid-js";
import { hydrate, render } from "solid-js/web";
import { GrantProvider } from "src/context/GrantProvider";
import { createOffice } from "src/stories/createOffice.fixture";
import {
  drawnByServer,
  editor,
  loaded,
} from "src/stories/drawnByServer.fixture";
import { drawn, Page } from "src/stories/Page.fixture";
import { beforeEach, expect, onTestFinished, test } from "vitest";

type Office = ReturnType<typeof createOffice>;

const createPage =
  ({ grant }: Office, first?: { loaded: typeof loaded }) =>
  () => (
    <GrantProvider grant={grant} {...first}>
      <Page />
    </GrantProvider>
  );

/** The browser takes over the page that the server drew. */
const wake = (html: string, page: ReturnType<typeof createPage>) => {
  const container = document.createElement("div");

  container.innerHTML = html;

  const before = container.firstElementChild;
  const stop = hydrate(page, container);

  onTestFinished(stop);
  // The same element, or Solid would have drawn it once more.
  expect(container.firstElementChild).toBe(before);
  expect(container.childElementCount).toBe(1);

  return container;
};

beforeEach(() => {
  drawn.splice(0);
  // What the script of `generateHydrationScript` leaves in a page.
  Reflect.set(globalThis, "_$HY", {
    events: [],
    completed: new WeakSet(),
    r: {},
  });
});

test("without rights of the server its page knows nothing, and the browser fills it in", async () => {
  const office = createOffice();

  await office.become(editor);

  const page = wake(drawnByServer.withoutRights, createPage(office));

  expect(drawn[0]).toBe("unknown, idle");
  expect(page.textContent).toBe("yes, ready");
});

test("with the rights of the server nothing blinks", async () => {
  const office = createOffice();

  await office.grant.start({ who: "ada", loaded });

  const page = wake(drawnByServer.withRights, createPage(office, { loaded }));

  expect(page.textContent).toMatch(/^yes, /);
  expect(drawn.filter((line) => !line.startsWith("yes"))).toEqual([]);
});

test("a part that is still loading keeps nobody in the past", async () => {
  const office = createOffice();

  let arrive = () => {};

  // Solid keeps every `onMount` waiting for this one, also in the next test, so it has to arrive one day.
  const Slow = lazy(async () => {
    await new Promise<void>((resolve) => {
      arrive = resolve;
    });

    return { default: () => null };
  });

  onTestFinished(() => arrive());

  await office.become(editor);

  const page = wake(drawnByServer.withoutRights, () => (
    <GrantProvider grant={office.grant}>
      <Page />
      <Slow />
    </GrantProvider>
  ));

  await Promise.resolve();

  // The rights and the status wake up together.
  expect(drawn).toEqual(["unknown, idle", "yes, ready"]);

  await office.become();

  expect(page.textContent).toBe("no, ready");
});

test("what comes on the screen afterwards has the right answer at once", async () => {
  const office = createOffice();
  const container = document.createElement("div");

  await office.become(editor);
  onTestFinished(render(createPage(office), container));

  expect(drawn).toEqual(["yes, ready"]);
  expect(container.textContent).toBe("yes, ready");
});

test("and so has a new part of a page that a server drew", async () => {
  const office = createOffice();
  const container = document.createElement("div");

  await office.become(editor);
  wake(drawnByServer.withoutRights, createPage(office));
  await Promise.resolve();
  drawn.splice(0);
  onTestFinished(render(createPage(office), container));

  expect(drawn).toEqual(["yes, ready"]);
});
