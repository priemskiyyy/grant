import { GrantProvider, useRights } from "@priemskiyyy/grant-react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { grant, mine } from "./grant.ts";

declare module "@priemskiyyy/grant-react" {
  interface Register {
    grant: typeof grant;
  }
}

const Row = () => {
  const { status } = useRights(({ folder }) => folder.delete(mine));

  return createElement("button", { disabled: status !== "yes" }, status);
};

console.log(
  renderToString(
    createElement(GrantProvider, {
      grant,
      loaded: {
        who: { id: "ada" },
        held: [{ role: "editor", on: "everywhere" }],
      },
      children: createElement(Row),
    }),
  ),
);
