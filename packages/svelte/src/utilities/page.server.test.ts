import { render } from "svelte/server";
import { expect, test, vi } from "vitest";
import { createOffice } from "../stories/createOffice.fixture.js";
import {
  drawnByServer,
  editor,
  loaded,
} from "../stories/drawnByServer.fixture.js";
import Screen from "../stories/Screen.fixture.svelte";

const draw = (
  { grant }: ReturnType<typeof createOffice>,
  first?: { loaded: typeof loaded },
) => render(Screen, { props: { grant, ...first } }).body;

test("without rights of somebody the page knows nothing", () => {
  expect(draw(createOffice())).toBe(drawnByServer.withoutRights);
});

test("the Grant of a module that a server shares tells nobody what another person may do, and nobody listens to it", async () => {
  const office = createOffice();

  const heard = [
    vi.spyOn(office.grant.rights, "subscribe"),
    vi.spyOn(office.grant.status, "subscribe"),
  ];

  await office.become(editor);

  expect(draw(office)).toBe(drawnByServer.withoutRights);

  for (const subscribe of heard) {
    expect(subscribe).not.toHaveBeenCalled();
  }
});

test("with the rights of somebody the first picture is right", () => {
  expect(draw(createOffice(), { loaded })).toBe(drawnByServer.withRights);
});
