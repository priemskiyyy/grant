// @vitest-environment jsdom
import type { AdapterAnswer, HeldOf } from "@priemskiyyy/grant";
import { useGrantStatus } from "src/composables/useGrantStatus";
import { useRights } from "src/composables/useRights";
import { GrantProvider } from "src/context/GrantProvider";
import { createOffice } from "src/stories/createOffice.fixture";
import { createFolder, resources } from "src/stories/office.fixture";
import { expect, onTestFinished, test, vi } from "vitest";
import {
  createSSRApp,
  defineAsyncComponent,
  defineComponent,
  effectScope,
  h,
  nextTick,
  ref,
  Suspense,
  watchEffect,
} from "vue";
import type { Component, ComputedRef } from "vue";
import { renderToString } from "vue/server-renderer";

const editor: HeldOf<typeof resources> = { role: "editor", on: "everywhere" };

const loaded: AdapterAnswer<typeof resources> = {
  revision: 1,
  who: { id: "ada" },
  held: [editor],
};

const drawn: string[] = [];

const Page = defineComponent(() => {
  const status = useGrantStatus();
  const rename = useRights(({ folder }) => folder.rename(createFolder("f1")));

  return () => {
    const line = `${rename.value.status}, ${status.value.status}`;

    drawn.push(line);

    return h("p", line);
  };
});

type Office = ReturnType<typeof createOffice>;

const createPage = (
  { grant }: Office,
  first?: { loaded: typeof loaded },
  screen: Component = Page,
) => createSSRApp(() => h(GrantProvider, { grant, ...first }, () => h(screen)));

/** The browser takes over the page that the server drew. */
const wake = async (html: string, page: ReturnType<typeof createPage>) => {
  const container = document.createElement("div");
  const complain = vi.spyOn(console, "warn").mockReturnValue();
  const report = vi.spyOn(console, "error").mockReturnValue();

  container.innerHTML = html;
  drawn.splice(0);
  page.mount(container);
  onTestFinished(() => {
    page.unmount();
  });

  const before = [...drawn];

  await nextTick();

  // Vue says so when the page of the browser is another one than that of the server.
  expect(complain).not.toHaveBeenCalled();
  expect(report).not.toHaveBeenCalled();

  return { container, before };
};

test("without rights of the server its page knows nothing, and the browser fills it in", async () => {
  const office = createOffice();
  const html = await renderToString(createPage(createOffice()));

  expect(html).toContain("<p>unknown, idle</p>");

  await office.become(editor);

  const { container, before } = await wake(html, createPage(office));

  expect(before).toEqual(["unknown, idle"]);
  expect(container.textContent).toBe("yes, ready");
});

test("the Grant of a module that a server shares tells nobody what another person may do, and nobody listens to it", async () => {
  const office = createOffice();

  const heard = [
    vi.spyOn(office.grant.rights, "subscribe"),
    vi.spyOn(office.grant.status, "subscribe"),
  ];

  await office.become(editor);

  expect(await renderToString(createPage(office))).toContain(
    "<p>unknown, idle</p>",
  );

  for (const subscribe of heard) {
    expect(subscribe).not.toHaveBeenCalled();
  }
});

test("with the rights of the server the first picture is right, and nothing blinks afterwards", async () => {
  const office = createOffice();
  const html = await renderToString(createPage(createOffice(), { loaded }));

  expect(html).toContain("<p>yes, ready</p>");

  await office.grant.start({ who: "ada", loaded });

  const { container } = await wake(html, createPage(office, { loaded }));

  expect(container.textContent).toMatch(/^yes, /);
  expect(drawn.filter((line) => !line.startsWith("yes"))).toEqual([]);
});

test("a part of the page that wakes up later was drawn like the rest, and begins like that", async () => {
  const office = createOffice();
  const html = await renderToString(createPage(createOffice()));

  let arrive = (_: Component) => {};

  const Later = defineAsyncComponent(
    () =>
      new Promise<Component>((resolve) => {
        arrive = resolve;
      }),
  );

  await office.become(editor);

  const { container } = await wake(html, createPage(office, undefined, Later));

  expect(container.textContent).toBe("unknown, idle");
  expect(drawn).toEqual([]);

  arrive(Page);
  await expect.poll(() => container.textContent).toBe("yes, ready");

  expect(drawn[0]).toBe("unknown, idle");
  expect(console.warn).not.toHaveBeenCalled();
});

test("a part that is still loading keeps nobody in the past", async () => {
  const office = createOffice();
  const seen: string[] = [];

  const Slow = defineComponent(async () => {
    await new Promise(() => {});

    return () => null;
  });

  const Guard = defineComponent(() => {
    const status = useGrantStatus();
    const read = useRights(({ folder }) => folder.read(createFolder("f1")));

    watchEffect(
      () => seen.push(`${status.value.status} ${read.value.status}`),
      { flush: "sync" },
    );

    return () => null;
  });

  // Vue keeps every `onMounted` in here waiting for the slow one.
  const Screen = defineComponent(
    () => () => h(Suspense, () => h("div", [h(Page), h(Guard), h(Slow)])),
  );

  const html = await renderToString(
    createPage(createOffice(), undefined, () =>
      h("div", [h(Page), h(Guard), h("i")]),
    ),
  );

  seen.splice(0);
  await office.become(editor);

  const { container } = await wake(html, createPage(office, undefined, Screen));

  expect(container.textContent).toBe("yes, ready");
  // The rights and the status wake up together.
  expect(seen).toEqual(["idle unknown", "ready yes"]);

  await office.become();
  await nextTick();

  expect(container.textContent).toBe("no, ready");
});

test("a composable that two components share goes on when the first one leaves", async () => {
  const office = createOffice();
  const isOpen = ref(true);

  const createScreen = () => {
    const scope = effectScope(true);

    let shared: ComputedRef<string> | undefined;

    /** As a store does it, and `createSharedComposable` of VueUse. */
    const useShared = () => {
      shared =
        shared ??
        scope.run(() =>
          useRights(({ folder }) => folder.rename(createFolder("f1")).status),
        );

      return shared;
    };

    const Reader = defineComponent(() => {
      const status = useShared();

      return () => h("i", status?.value);
    });

    return () =>
      h("div", [...(isOpen.value ? [h(Reader)] : [h("b")]), h(Reader)]);
  };

  const html = await renderToString(
    createPage(createOffice(), { loaded }, createScreen()),
  );

  await office.grant.start({ who: "ada", loaded });

  const { container } = await wake(
    html,
    createPage(office, { loaded }, createScreen()),
  );

  expect(container.textContent).toBe("yesyes");

  isOpen.value = false;
  await nextTick();
  await office.become();
  await nextTick();

  expect(container.textContent).toBe("no");
});

test("a composable goes on when the component that began it never got ready", async () => {
  const office = createOffice();
  const isOpen = ref(true);
  const scope = effectScope(true);

  let shared: ComputedRef<string> | undefined;

  const Slow = defineComponent(async () => {
    shared = scope.run(() =>
      useRights(({ folder }) => folder.rename(createFolder("f1")).status),
    );

    await new Promise(() => {});

    return () => null;
  });

  const Screen = defineComponent(
    () => () =>
      h(Suspense, () => h("div", [isOpen.value ? h(Slow) : h("i", "gone")])),
  );

  const html = await renderToString(
    createPage(createOffice(), { loaded }, () => h("div", [h("i")])),
  );

  await office.grant.start({ who: "ada", loaded });
  await wake(html, createPage(office, { loaded }, Screen));

  expect(shared?.value).toBe("yes");

  isOpen.value = false;
  await nextTick();
  await office.become();

  expect(shared?.value).toBe("no");
});

test("what comes on the screen afterwards has the right answer at once", async () => {
  const office = createOffice();
  const html = await renderToString(createPage(createOffice()));

  await office.become(editor);
  await wake(html, createPage(office));
  drawn.splice(0);
  office.show(Page);

  expect(drawn).toEqual(["yes, ready"]);
});
