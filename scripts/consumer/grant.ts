import { Grant, me, resource } from "@priemskiyyy/grant";
import type { Held } from "@priemskiyyy/grant";

export type Folder = {
  id: string;
  owner: string;
  team: string;
  isLocked: boolean;
};

export const resources = {
  folder: resource<Folder>()({
    can: ["read", "delete"],
    roles: {
      viewer: ["read"],
      editor: { read: "always", delete: { owner: me } },
    },
    never: { delete: { locked: { isLocked: true } } },
    inside: { team: "team" },
  }),
};

export const held: { [who: string]: Held[] } = {
  ada: [{ role: "editor", on: { type: "team", id: "t1" } }],
  bob: [{ role: "viewer", on: "everywhere" }],
};

export const grant = new Grant({
  resources,
  adapter: {
    load: async ({ who }) => ({
      revision: 1,
      who: { id: who },
      held: held[who] ?? [],
    }),
  },
});

export const mine: Folder = {
  id: "f1",
  owner: "ada",
  team: "t1",
  isLocked: false,
};

export const locked: Folder = { ...mine, id: "f2", isLocked: true };
