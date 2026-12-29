import { me, resource } from "@priemskiyyy/grant";
import type { Folder } from "src/types/Folder";
import type { Team } from "src/types/Team";
import type { Ticket } from "src/types/Ticket";

/** Who may do what. The server, the database and the page all ask this file. */
export const resources = {
  team: resource<Team>()({
    can: ["read", "invite"],
    roles: {
      admin: "everything",
      lead: "everything",
      agent: ["read"],
    },
  }),

  ticket: resource<Ticket>()({
    can: ["create", "read", "reply", "edit", "close", "delete"],
    roles: {
      admin: "everything",
      lead: ["create", "read", "reply", "edit", "close"],
      agent: {
        create: "always",
        read: "always",
        reply: { assignee: me },
        close: { assignee: me },
      },
      customer: { create: { author: me }, read: { author: me } },
    },
    never: {
      reply: { closed: { state: "closed" } },
      close: { closed: { state: "closed" } },
      delete: { open: { state: "open" } },
    },
    inside: { team: "team" },
    only: { note: { read: ["lead", "agent"], write: ["lead"] } },
  }),

  folder: resource<Folder>()({
    can: ["read", "rename", "share", "delete"],
    roles: {
      admin: "everything",
      editor: {
        read: "always",
        rename: "always",
        share: "always",
        delete: { owner: me },
      },
      viewer: ["read"],
      agent: ["read"],
      lead: ["read", "rename", "share"],
    },
    never: { delete: { locked: { isLocked: true } } },
    inside: { team: "team" },
  }),
};
