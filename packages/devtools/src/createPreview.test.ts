import { Grant } from "@priemskiyyy/grant";
import { createPreview } from "src/createPreview";
import {
  createOffice,
  EDITOR,
  MINE,
  resources,
} from "src/stories/createOffice.fixture";
import { expect, test } from "vitest";

test("the screen follows at once, and comes back", async () => {
  const { grant, preview, settle } = createOffice();
  const canDelete = () => grant.rights.get().folder.delete(MINE);

  await grant.start({ who: "ada" });
  expect(canDelete()).toEqual({ status: "yes" });
  expect(preview.seen.get()).toBeNull();

  preview.see({ role: "viewer", on: "everywhere" });
  await settle();
  expect(canDelete()).toEqual({
    status: "no",
    because: "role",
    needs: ["editor"],
  });
  expect(preview.seen.get()).toEqual([{ role: "viewer", on: "everywhere" }]);

  preview.see();
  await settle();
  expect(grant.rights.get().folder.read(MINE)).toEqual({
    status: "no",
    because: "role",
    needs: ["viewer", "editor"],
  });

  preview.stop();
  await settle();
  expect(canDelete()).toEqual({ status: "yes" });
  expect(preview.seen.get()).toBeNull();
});

test("the server is asked for the same person, and hears nothing of it", async () => {
  const { grant, preview, server, settle } = createOffice();

  await grant.start({ who: "ada" });
  preview.see({ role: "viewer", on: "everywhere" });
  await settle();

  expect(server.asked).toEqual(["ada", "ada"]);
  expect(grant.diagnostics.get().who).toBe("ada");
});

test("what changed on the server is there when it is over", async () => {
  const { grant, preview, give, settle } = createOffice();

  await grant.start({ who: "ada" });
  preview.see({ role: "viewer", on: "everywhere" });
  await settle();
  give();
  await settle();
  expect(grant.diagnostics.get().held).toEqual([
    { role: "viewer", on: "everywhere" },
  ]);

  preview.stop();
  await settle();
  expect(grant.diagnostics.get().held).toEqual([]);
});

test("whoever chooses twice before the server answers sees the second one", async () => {
  const { grant, preview, server, settle } = createOffice();

  await grant.start({ who: "ada" });
  server.pause();
  preview.see({ role: "viewer", on: "everywhere" });
  await settle();
  preview.see();
  server.resume();
  await settle();

  expect(grant.diagnostics.get().held).toEqual([]);
});

test("a server that does not answer stays one that does not answer", async () => {
  const { grant, preview, server, settle } = createOffice();

  server.fail(new Error("503"));
  await grant.start({ who: "ada" });
  preview.see({ role: "editor", on: "everywhere" });
  await settle();

  expect(grant.rights.get().folder.read(MINE)).toEqual({
    status: "unknown",
    because: "rights",
  });
  grant.dispose();
});

test("before somebody uses it, the answer of your adapter goes through untouched", async () => {
  const answer = { who: { id: "ada" }, held: [EDITOR], revision: 7 };

  const preview = createPreview<typeof resources>({
    load: async () => answer,
  });

  const { signal } = new AbortController();

  expect(await preview.adapter.load({ who: "ada", signal })).toBe(answer);

  // To stop what never began is nothing.
  preview.stop();
  expect(await preview.adapter.load({ who: "ada", signal })).toBe(answer);
});

test("it listens to your adapter, and lets go of it", async () => {
  const { grant, server, preview, settle } = createOffice();

  await grant.start({ who: "ada" });
  expect(server.isListening()).toBe(true);

  grant.dispose();
  expect(server.isListening()).toBe(false);

  // Nobody is there who could load.
  preview.see();
  await settle();
  expect(server.asked).toEqual(["ada"]);
});

test("an adapter that cannot listen is fine", async () => {
  const preview = createPreview<typeof resources>({
    load: async ({ who }) => ({ who: { id: who }, held: [], revision: 1 }),
  });

  const grant = new Grant({ resources, adapter: preview.adapter });

  await grant.start({ who: "ada" });
  preview.see({ role: "editor", on: "everywhere" });
  await expect
    .poll(() => grant.rights.get().folder.read(MINE))
    .toEqual({ status: "yes" });
  grant.dispose();
});

test("whoever stopped listening hears nothing", () => {
  const { preview } = createOffice();
  const heard: string[] = [];
  const stop = preview.seen.subscribe(() => heard.push("one"));

  preview.seen.subscribe(() => heard.push("two"));
  preview.see();
  stop();
  preview.stop();

  expect(heard).toEqual(["one", "two", "two"]);
});

test("whoever leaves in the middle hears nothing more", () => {
  const { preview } = createOffice();
  const heard: string[] = [];

  preview.seen.subscribe(() => {
    heard.push("one");
    stopOther();
  });

  const stopOther = preview.seen.subscribe(() => heard.push("two"));

  preview.see();

  expect(heard).toEqual(["one"]);
});

test("after a Grant let go of it, nobody loads", () => {
  const { preview } = createOffice();
  const heard: string[] = [];

  const stop = preview.adapter.listen?.({
    who: "ada",
    changed: () => heard.push("changed"),
  });

  preview.see();
  expect(heard).toEqual(["changed"]);
  stop?.();
  preview.stop();
  expect(heard).toEqual(["changed"]);
});
