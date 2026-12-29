// @vitest-environment jsdom
import { Grant, GrantError } from "@priemskiyyy/grant";
import type { HeldOf } from "@priemskiyyy/grant";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { useGrant } from "src/composables/useGrant";
import { useGrantStatus } from "src/composables/useGrantStatus";
import { useRights } from "src/composables/useRights";
import { GrantProvider } from "src/context/GrantProvider";
import { createOffice } from "src/stories/createOffice.fixture";
import { createFolder, resources } from "src/stories/office.fixture";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  defineComponent,
  effectScope,
  h,
  nextTick,
  reactive,
  ref,
  shallowRef,
  Suspense,
  watchEffect,
} from "vue";
import type { Component } from "vue";

enableAutoUnmount(afterEach);

type Role = HeldOf<typeof resources>;

const viewer = { role: "viewer", on: "everywhere" } satisfies Role;
const editor = { role: "editor", on: "everywhere" } satisfies Role;

const onFolder = (id: string): Role => ({
  role: "editor",
  on: { type: "folder", id },
});

/** Hands out what a composable gives, from the setup of a component. */
const keep = <Found>(run: () => Found) => {
  const kept: Found[] = [];

  const Keeper = defineComponent(() => {
    kept.push(run());

    return () => null;
  });

  return {
    Keeper,
    get: () => {
      const [found] = kept;

      if (found === undefined) {
        throw new Error("The component was not drawn.");
      }

      return found;
    },
  };
};

describe("a long list", () => {
  test("a right for one row draws this row and no other", async () => {
    const { become, show } = createOffice();
    const drawn: string[] = [];

    const Row = defineComponent(
      ({ id }: { id: string }) => {
        const decision = useRights(({ folder }) =>
          folder.rename(createFolder(id)),
        );

        return () => {
          drawn.push(`${id} ${decision.value.status}`);

          return h("p", decision.value.status);
        };
      },
      { props: ["id"] },
    );

    const ids = Array.from({ length: 200 }, (_, index) => `f${index}`);

    await become(viewer);
    show(() => ids.map((id) => h(Row, { key: id, id })));
    drawn.splice(0);
    await become(viewer, onFolder("f7"));
    await nextTick();

    expect(drawn).toEqual(["f7 yes"]);

    await become(viewer, onFolder("f7"));
    await nextTick();

    expect(drawn).toEqual(["f7 yes"]);
  });

  test("asks in a loop with everything in its hands", async () => {
    const { become, show } = createOffice();

    const List = defineComponent(() => {
      const rights = useRights();

      return () =>
        ["f1", "f2", "f3"].filter(
          (id) => rights.value.folder.read(createFolder(id)).status === "yes",
        );
    });

    await become(onFolder("f1"));

    const page = show(List);

    expect(page.text()).toBe("f1");

    await become(viewer);
    await nextTick();

    expect(page.text()).toBe("f1f2f3");
  });
});

test("no row is asked again when only the status is another one", async () => {
  const { grant, become, show } = createOffice();
  const select = vi.fn<() => void>();
  const answer = keep(() => useRights(select));

  await become(editor);
  show(answer.Keeper);

  const stop = watchEffect(() => answer.get().value, { flush: "sync" });

  await grant.refresh();

  expect(select).toHaveBeenCalledOnce();

  await become();

  expect(select).toHaveBeenCalledTimes(2);

  stop();
});

describe("an answer on the screen", () => {
  test("follows the row and the rights, without a reload", async () => {
    const { become, show } = createOffice();
    const id = ref("f1");

    const decision = keep(() =>
      useRights(({ folder }) => folder.rename(createFolder(id.value))),
    );

    await become(onFolder("f1"));
    show(decision.Keeper);

    expect(decision.get().value.status).toBe("yes");

    id.value = "f2";

    expect(decision.get().value.status).toBe("no");

    id.value = "f1";
    await become();

    expect(decision.get().value.status).toBe("no");
  });

  test("follows a field of the row that somebody changed on the screen", async () => {
    const { become, show } = createOffice();
    const row = reactive(createFolder("f1"));
    const decision = keep(() => useRights(({ folder }) => folder.delete(row)));

    await become(editor);
    show(decision.Keeper);

    expect(decision.get().value.status).toBe("no");

    row.owner = "ada";

    expect(decision.get().value.status).toBe("yes");
  });

  test("is the same object while it says the same, and then nobody is told", async () => {
    const { become, show } = createOffice();
    const told = vi.fn<(decision: unknown) => void>();

    const decision = keep(() =>
      useRights(({ folder }) => folder.rename(createFolder("f1"))),
    );

    await become(viewer);
    show(decision.Keeper);

    const stop = watchEffect(() => told(decision.get().value), {
      flush: "sync",
    });

    await become(viewer, viewer);

    expect(told.mock.calls).toEqual([
      [{ status: "no", because: "role", needs: ["editor"] }],
    ]);

    await become(editor);

    expect(told).toHaveBeenCalledTimes(2);

    stop();
  });

  test("goes away by itself when the role ends", async () => {
    vi.useFakeTimers({ now: 0 });

    const { become, show } = createOffice();

    const decision = keep(() =>
      useRights(({ folder }) => folder.rename(createFolder("f1")).status),
    );

    await become({ ...editor, until: 1_000 });
    show(decision.Keeper);

    expect(decision.get().value).toBe("yes");

    await vi.advanceTimersByTimeAsync(1_000);
    vi.useRealTimers();

    expect(decision.get().value).toBe("no");
  });
});

test("whoever leaves the screen listens no more", async () => {
  const { grant, become, show } = createOffice();
  const stops: (() => void)[] = [];
  const { subscribe } = grant.rights;

  vi.spyOn(grant.rights, "subscribe").mockImplementation((listener) => {
    const stop = vi.fn(subscribe(listener));

    stops.push(stop);

    return stop;
  });
  await become(editor);
  show(keep(useRights).Keeper).unmount();

  expect(stops).toHaveLength(1);
  expect(stops[0]).toHaveBeenCalledOnce();
});

test("after an await the Grant knows more than what was read before", async () => {
  const { become, show } = createOffice();
  const kept = keep(() => ({ rights: useRights(), grant: useGrant() }));

  await become(editor);
  show(kept.Keeper);

  const { rights, grant } = kept.get();
  const before = rights.value;

  await become();

  expect(before.folder.rename(createFolder("f1")).status).toBe("yes");
  expect(
    grant.value.rights.get().folder.rename(createFolder("f1")).status,
  ).toBe("no");
});

test("the status says how the loading goes", async () => {
  const { become, fail, forget, show } = createOffice();
  const status = keep(useGrantStatus);

  show(status.Keeper);

  expect(status.get().value).toEqual({ status: "idle" });

  await become(viewer);

  expect(status.get().value).toEqual({ status: "ready" });

  await fail();

  expect(status.get().value).toMatchObject({
    status: "failed",
    hasRights: true,
  });

  forget();

  expect(status.get().value).toEqual({ status: "idle" });
});

test("rights and status are of one moment, so that no guard sends away somebody who may stay", async () => {
  const { become, show } = createOffice();
  const seen: string[] = [];

  const Guard = defineComponent(() => {
    const status = useGrantStatus();
    const read = useRights(({ folder }) => folder.read(createFolder("f1")));

    watchEffect(
      () => seen.push(`${status.value.status} ${read.value.status}`),
      { flush: "sync" },
    );

    return () => null;
  });

  show(Guard);
  await become(viewer);

  expect(seen).not.toContain("ready unknown");
  expect(seen.at(-1)).toBe("ready yes");
});

describe("a provider", () => {
  const Answer = defineComponent(() => {
    const status = useRights(
      ({ folder }) => folder.rename(createFolder("f1")).status,
    );

    return () => h("p", status.value);
  });

  test("inside another one shows its part as somebody else sees it", async () => {
    const mine = createOffice();
    const theirs = createOffice();

    await mine.become(editor);
    await theirs.become(viewer);

    const page = mine.show(() => [
      h(Answer),
      h(GrantProvider, { grant: theirs.grant }, () => h(Answer)),
    ]);

    expect(page.text()).toBe("yesno");
  });

  test("that gets another Grant shows what that one says", async () => {
    const mine = createOffice();
    const theirs = createOffice();
    const shown = shallowRef(mine.grant);

    await mine.become(editor);
    await theirs.become(viewer);

    const page = mount(() =>
      h(GrantProvider, { grant: shown.value }, () => h(Answer)),
    );

    expect(page.text()).toBe("yes");

    shown.value = theirs.grant;
    await nextTick();

    expect(page.text()).toBe("no");

    await theirs.become(editor);
    await mine.become();
    await nextTick();

    expect(page.text()).toBe("yes");
  });

  test("and another row in the same moment never shows the row of the one with the rights of the other", async () => {
    const mine = createOffice();
    const theirs = createOffice();
    const shown = shallowRef({ grant: mine.grant, id: "f1" });
    const drawn: string[] = [];

    const Row = defineComponent(
      (props: { id: string }) => {
        const decision = useRights(({ folder }) =>
          folder.rename(createFolder(props.id)),
        );

        return () => {
          drawn.push(`${props.id} ${decision.value.status}`);

          return null;
        };
      },
      { props: ["id"] },
    );

    await mine.become(editor);
    await theirs.become(onFolder("f1"));

    mount(() =>
      h(GrantProvider, { grant: shown.value.grant }, () =>
        h(Row, { id: shown.value.id }),
      ),
    );

    shown.value = { grant: theirs.grant, id: "f2" };
    await nextTick();

    expect(drawn).toEqual(["f1 yes", "f2 no"]);
  });

  test("reads a Grant that somebody keeps in a ref, although the compiler says no", async () => {
    const { grant, become } = createOffice();
    // Through the proxy of Vue, no class can read what is private in it.
    const kept: object = reactive({ grant });
    const Loose: Component = GrantProvider;

    await become(editor);

    const page = mount(() => h(Loose, kept, () => h(Answer)));

    expect(page.text()).toBe("yes");
  });

  test("that is missing is named, together with whoever looked for it", () => {
    vi.spyOn(console, "warn").mockReturnValue();

    expect(() => mount(keep(useRights).Keeper)).toThrow(GrantError);
    expect(() => mount(keep(useRights).Keeper)).toThrow(
      'Grant: useRights() needs a <GrantProvider :grant="grant"> above it, and is asked in the setup of a component.',
    );
    expect(() => mount(keep(useGrant).Keeper)).toThrow("useGrant() needs");

    expect(() => mount(keep(useGrantStatus).Keeper)).toThrow(
      "useGrantStatus() needs",
    );
    expect(() =>
      mount(GrantProvider, {
        props: { grant: new Grant({ resources }) },
        slots: { default: () => h(Answer) },
      }),
    ).not.toThrow();
  });

  test("answers in a setup and nowhere else, because nobody would ever stop to listen", async () => {
    const { become, show } = createOffice();
    const failures: unknown[] = [];

    const Late = defineComponent(async () => {
      await nextTick();

      try {
        useRights();
      } catch (error) {
        failures.push(error);
      }

      return () => null;
    });

    const Plain = () => h("p", useGrantStatus().value.status);

    await become(editor);
    show(() => h(Suspense, () => h(Late)));
    await expect.poll(() => failures).toHaveLength(1);

    expect(failures[0]).toBeInstanceOf(GrantError);

    vi.spyOn(console, "warn").mockReturnValue();

    expect(() => show(Plain)).toThrow("useGrantStatus() needs");
    expect(() => effectScope(true).run(() => useGrant())).toThrow(
      "useGrant() needs",
    );
  });
});
