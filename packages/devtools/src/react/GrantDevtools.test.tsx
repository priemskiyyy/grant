// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { GrantDevtools } from "src/react/GrantDevtools";
import { createOffice } from "src/stories/createOffice.fixture";
import { expect, test } from "vitest";

const count = () =>
  [...document.body.children].filter(({ shadowRoot }) => shadowRoot !== null)
    .length;

test("it is there for as long as it is on the page, once for each recorder", () => {
  const { recorder } = createOffice();
  const { rerender, unmount } = render(<GrantDevtools recorder={recorder} />);

  expect(count()).toBe(1);

  rerender(<GrantDevtools recorder={recorder} />);
  rerender(<GrantDevtools recorder={createOffice().recorder} />);
  expect(count()).toBe(1);

  unmount();
  expect(count()).toBe(0);
});

test("a server draws nothing", () => {
  expect(
    renderToString(<GrantDevtools recorder={createOffice().recorder} />),
  ).toBe("");
});
