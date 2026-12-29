import { stdout } from "node:process";
import { Grant, me, resource } from "@priemskiyyy/grant";
import type { Folder } from "src/types/Folder";

console.log("somebody talks");
process.stdout.write("somebody writes\n");
stdout.write("somebody imports it\n");

export const grant = new Grant({
  resources: {
    folder: resource<Folder>()({
      can: ["read", "delete"],
      roles: { editor: { read: "always", delete: { owner: me } } },
    }),
  },
  adapter: {
    load: async ({ who }) => ({
      revision: 1,
      who: { id: who },
      held: [{ role: "editor", on: "everywhere" }],
    }),
  },
});
