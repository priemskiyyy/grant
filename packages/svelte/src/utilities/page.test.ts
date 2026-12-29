import { flushSync, hydrate, mount, unmount } from "svelte";
import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { createOffice } from "../stories/createOffice.fixture.js";
import { drawn } from "../stories/drawn.fixture.js";
import {
  drawnByServer,
  editor,
  loaded,
} from "../stories/drawnByServer.fixture.js";
import Late from "../stories/Late.fixture.svelte";
import Screen from "../stories/Screen.fixture.svelte";

/** The browser takes over the page that the server drew. */
const wake = (html: string, props: Parameters<typeof Screen>[1]) => {
  const target = document.createElement("div");
  const complain = vi.spyOn(console, "warn").mockReturnValue();

  target.innerHTML = html;

  const page = hydrate(Screen, { target, props });

  onTestFinished(() => unmount(page));

  const before = target.textContent;

  flushSync();

  // Svelte says so when the page of the browser is another one than that of the server.
  expect(complain).not.toHaveBeenCalled();

  return { target, before };
};

beforeEach(() => {
  drawn.splice(0);
});

test("without rights of the server its page knows nothing, and the browser fills it in", async () => {
  const { grant, become } = createOffice();

  await become(editor);

  const { target } = wake(drawnByServer.withoutRights, { grant });

  expect(drawn[0]).toBe("unknown, idle");
  expect(target.textContent).toBe("yes, ready");
});

test("with the rights of the server nothing blinks", async () => {
  const { grant } = createOffice();

  await grant.start({ who: "ada", loaded });

  const { target } = wake(drawnByServer.withRights, { grant, loaded });

  expect(target.textContent).toMatch(/^yes, /);
  expect(drawn.filter((line) => !line.startsWith("yes"))).toEqual([]);
});

test("what comes on the screen afterwards has the right answer at once, also with a provider of its own", async () => {
  const { grant, become } = createOffice();
  const target = document.createElement("div");

  await become(editor);

  const page = mount(Late, { target, props: { grant } });

  onTestFinished(() => unmount(page));
  flushSync();
  target.querySelector("button")?.click();
  flushSync();

  expect(drawn).toEqual(["yes, ready", "yes, ready"]);
});
