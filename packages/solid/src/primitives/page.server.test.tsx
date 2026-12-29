import { createRoot } from "solid-js";
import { renderToString } from "solid-js/web";
import { GrantProvider } from "src/context/GrantProvider";
import { createOffice } from "src/stories/createOffice.fixture";
import {
  drawnByServer,
  editor,
  loaded,
} from "src/stories/drawnByServer.fixture";
import { drawn, Page } from "src/stories/Page.fixture";
import { expect, test, vi } from "vitest";

const draw = (
  { grant }: ReturnType<typeof createOffice>,
  first?: { loaded: typeof loaded },
) =>
  renderToString(() => (
    <GrantProvider grant={grant} {...first}>
      <Page />
    </GrantProvider>
  ));

// The first one here, because Solid remembers a page that it drew.
test("a part that a server makes without a page listens to nothing, either", async () => {
  const office = createOffice();
  const subscribe = vi.spyOn(office.grant.rights, "subscribe");

  await office.become(editor);
  drawn.splice(0);

  createRoot(() => (
    <GrantProvider grant={office.grant}>
      <Page />
    </GrantProvider>
  ));

  expect(drawn).toEqual(["unknown, idle"]);
  expect(subscribe).not.toHaveBeenCalled();
});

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
