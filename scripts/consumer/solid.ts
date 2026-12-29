import { GrantProvider, useRights } from "@priemskiyyy/grant-solid";
import { createComponent } from "solid-js";
import { renderToString } from "solid-js/web";
import { grant, mine } from "./grant.ts";

declare module "@priemskiyyy/grant-solid" {
  interface Register {
    grant: typeof grant;
  }
}

const Row = () => {
  const decision = useRights(({ folder }) => folder.delete(mine));

  return decision().status;
};

console.log(
  renderToString(() =>
    createComponent(GrantProvider, {
      grant,
      loaded: {
        who: { id: "ada" },
        held: [{ role: "editor", on: "everywhere" }],
      },
      get children() {
        return createComponent(Row, {});
      },
    }),
  ),
);
