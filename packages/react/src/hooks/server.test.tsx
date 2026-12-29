// @vitest-environment jsdom
import type { AdapterAnswer, HeldOf } from "@priemskiyyy/grant";
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { GrantProvider } from "src/context/GrantProvider";
import { useGrantStatus } from "src/hooks/useGrantStatus";
import { useRights } from "src/hooks/useRights";
import { createOffice } from "src/stories/createOffice.fixture";
import { createFolder, resources } from "src/stories/office.fixture";
import { expect, onTestFinished, test, vi } from "vitest";

const editor: HeldOf<typeof resources> = { role: "editor", on: "everywhere" };

const loaded: AdapterAnswer<typeof resources> = {
  revision: 1,
  who: { id: "ada" },
  held: [editor],
};

const drawn: string[] = [];

const Page = () => {
  const { status } = useGrantStatus();

  const rename = useRights(({ folder }) => folder.rename(createFolder("f1")));

  const line = `${rename.status}, ${status}`;

  drawn.push(line);

  return <p>{line}</p>;
};

type Office = ReturnType<typeof createOffice>;

const createPage = ({ grant }: Office, first?: { loaded: typeof loaded }) => (
  <GrantProvider grant={grant} {...first}>
    <Page />
  </GrantProvider>
);

/** The browser takes over the page that the server drew. */
const wake = async (
  html: string,
  office: Office,
  first?: { loaded: typeof loaded },
) => {
  const container = document.createElement("div");
  const onRecoverableError = vi.fn();

  container.innerHTML = html;
  drawn.splice(0);

  const root = await act(() =>
    hydrateRoot(container, createPage(office, first), { onRecoverableError }),
  );

  onTestFinished(() => {
    act(() => {
      root.unmount();
    });
  });
  expect(onRecoverableError).not.toHaveBeenCalled();

  return container;
};

test("without rights of the server its page knows nothing, and the browser fills it in", async () => {
  const office = createOffice();
  const html = renderToString(createPage(createOffice()));

  expect(html).toBe("<p>unknown, idle</p>");

  await office.become(editor);

  const container = await wake(html, office);

  expect(container.textContent).toBe("yes, ready");
});

test("the Grant of a module that a server shares tells nobody what another person may do", async () => {
  const office = createOffice();

  await office.become(editor);

  expect(renderToString(createPage(office))).toBe("<p>unknown, idle</p>");
});

test("with the rights of the server the first picture is right, and nothing blinks afterwards", async () => {
  const office = createOffice();
  const html = renderToString(createPage(createOffice(), { loaded }));

  expect(html).toBe("<p>yes, ready</p>");

  await office.grant.start({ who: "ada", loaded });

  const container = await wake(html, office, { loaded });

  expect(container.textContent).toMatch(/^yes, /);
  expect(drawn.filter((line) => !line.startsWith("yes"))).toEqual([]);
});
