import { GrantProvider, useRights } from "@priemskiyyy/grant-vue";
import { createSSRApp, defineComponent, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { grant, mine } from "./grant.ts";

declare module "@priemskiyyy/grant-vue" {
  interface Register {
    grant: typeof grant;
  }
}

const Row = defineComponent(() => {
  const decision = useRights(({ folder }) => folder.delete(mine));

  return () =>
    h(
      "button",
      { disabled: decision.value.status !== "yes" },
      decision.value.status,
    );
});

const app = createSSRApp(() =>
  h(
    GrantProvider,
    {
      grant,
      loaded: {
        who: { id: "ada" },
        held: [{ role: "editor", on: "everywhere" }],
      },
    },
    () => h(Row),
  ),
);

console.log(await renderToString(app));
