import type { AdapterAnswer, HeldOf } from "@priemskiyyy/grant";
import type { resources } from "src/stories/office.fixture";

export const editor: HeldOf<typeof resources> = {
  role: "editor",
  on: "everywhere",
};

export const loaded: AdapterAnswer<typeof resources> = {
  revision: 1,
  who: { id: "ada" },
  held: [editor],
};

/** The page of a server. One test draws it and compares, and the other one wakes it up, because Solid is compiled to something else for each of them. */
export const drawnByServer = {
  withoutRights: '<p data-hk="0000">unknown, idle</p>',
  withRights: '<p data-hk="0000">yes, ready</p>',
};
