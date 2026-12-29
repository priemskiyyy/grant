import { defineConfig } from "@priemskiyyy/grant-cli";
import { grant } from "src/grant";
import { rows } from "./src/rows";

export default defineConfig({
  grant,
  find: { folder: (id) => rows.find((one) => one.id === id) },
  attack: {
    folder: {
      rows,
      ask: ({ person, action, row }) =>
        grant.with(person.loaded).folder[action](row).status === "yes",
    },
  },
});
