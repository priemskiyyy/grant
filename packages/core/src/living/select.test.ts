import { select } from "src/living/select";
import { createTestGrant } from "src/mock/createTestGrant";
import { me } from "src/rules/me";
import { resource } from "src/rules/resource";
import { expect, test, vi } from "vitest";

type Folder = { id: string; team: string; owner: string };

const folder = resource<Folder>()({
  can: ["read", "delete"],
  roles: { viewer: ["read"], editor: { delete: { owner: me } } },
  inside: { team: "team" },
});

const MINE: Folder = { id: "f1", team: "t1", owner: "ada" };
const OTHER: Folder = { id: "f2", team: "t2", owner: "ada" };

const setup = async () => {
  const office = createTestGrant({ folder }, { who: { id: "ada" } });

  await office.become({ role: "viewer", on: "everywhere" });

  return office;
};

test("whoever asks for one answer hears only when that one says something else", async () => {
  const { grant, become } = await setup();
  const heard = vi.fn();
  const mine = select(grant.rights, (rights) => rights.folder.delete(MINE));
  const stop = mine.subscribe(heard);
  const before = mine.get();

  expect(before).toMatchObject({ status: "no", because: "role" });

  await become({ role: "editor", on: { type: "team", id: "t2" } });

  expect(heard).not.toHaveBeenCalled();
  // The same object, so that a screen that compares with `===` sees no change either.
  expect(mine.get()).toBe(before);

  await become({ role: "editor", on: { type: "team", id: "t1" } });

  expect(heard).toHaveBeenCalledOnce();
  expect(mine.get()).toEqual({ status: "yes" });

  stop();
  await become();

  expect(heard).toHaveBeenCalledOnce();
  expect(mine.get().status).toBe("no");
});

test("a question about a row that is another one by now is asked again", async () => {
  const { grant, become } = await setup();

  let row = MINE;

  const decision = select(grant.rights, (rights) => rights.folder.delete(row));

  await become({ role: "editor", on: { type: "team", id: "t1" } });

  expect(decision.get().status).toBe("yes");

  row = OTHER;

  expect(decision.get().status).toBe("no");
});

test("everybody hears for themselves, also after somebody else has looked", async () => {
  const { grant, become } = await setup();
  const [one, other] = [vi.fn(), vi.fn()];
  const mine = select(grant.rights, (rights) => rights.folder.delete(MINE));

  mine.subscribe(() => {
    mine.get();
    one();
  });
  mine.subscribe(other);
  await become({ role: "editor", on: { type: "team", id: "t1" } });

  expect(one).toHaveBeenCalledOnce();
  expect(other).toHaveBeenCalledOnce();
});
