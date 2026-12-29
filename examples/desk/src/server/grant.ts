import { Grant } from "@priemskiyyy/grant";
import { resources } from "src/resources";
import { loadRights } from "src/server/loadRights";

export const grant = new Grant({
  resources,
  adapter: { load: ({ who }) => loadRights(who) },
});
