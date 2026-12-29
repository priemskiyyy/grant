import type { AdapterAnswer, HeldOf } from "@priemskiyyy/grant";
import type { resources } from "./office.fixture.js";

export const editor: HeldOf<typeof resources> = {
  role: "editor",
  on: "everywhere",
};

export const loaded: AdapterAnswer<typeof resources> = {
  revision: 1,
  who: { id: "ada" },
  held: [editor],
};

/** The page of a server. One test draws it and compares, and the other one wakes it up, because Svelte is compiled to something else for each of them. */
export const drawnByServer = {
  withoutRights: "<!--[--><p>unknown, idle</p><!----><!--]-->",
  withRights: "<!--[--><p>yes, ready</p><!----><!--]-->",
};
