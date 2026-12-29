import { me, resource } from "@priemskiyyy/grant";

export type Folder = { id: string; team: string; owner: string | null };

const folder = resource<Folder>()({
  can: ["read", "rename", "delete"],
  roles: {
    viewer: ["read"],
    editor: { read: "always", rename: "always", delete: { owner: me } },
  },
  inside: { team: "team" },
});

export const resources = { folder };

/** A folder that belongs to nobody. */
export const createFolder = (id: string): Folder => ({
  id,
  team: "t1",
  owner: null,
});
