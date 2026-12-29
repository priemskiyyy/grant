import { me } from "src/rules/me";
import { my } from "src/rules/my";
import { resource } from "src/rules/resource";

/** An invented inbox that a company shares: channels, and conversations in them. */
export type Person = { id: string; teams: string[]; refunds?: number };

export type Workspace = { id: string; owner: string };

export type Channel = { id: string; workspace: string; isArchived: boolean };

export type Conversation = {
  id: string;
  workspace: string;
  channel: string;
  team: string | null;
  assignee: string | null;
  state: "open" | "done";
  followers: string[];
  note: string;
  deleted: Date | null;
};

export type Payment = {
  id: string;
  workspace: string;
  amount: number;
  approvedBy: string | null;
};

const workspace = resource<Workspace, Person>()({
  can: ["read", "rename", "invite", "leave"],
  roles: {
    owner: "everything",
    admin: ["read", "rename", "invite", "leave"],
    member: ["read", "leave"],
  },
  never: { leave: { last: { owner: me } } },
});

const channel = resource<Channel, Person>()({
  can: ["create", "read", "change", "invite"],
  roles: {
    owner: "everything",
    admin: "everything",
    lead: ["read", "change", "invite"],
    member: { read: { isArchived: false } },
  },
  inside: { workspace: "workspace" },
});

const conversation = resource<Conversation, Person>()({
  can: ["create", "read", "reply", "assign", "delete"],
  roles: {
    owner: "everything",
    admin: "everything",
    lead: ["create", "read", "reply", "assign"],
    member: {
      create: "always",
      read: [{ team: null }, { team: my("teams") }, { followers: { has: me } }],
      reply: [{ assignee: me }, { assignee: null, team: my("teams") }],
    },
  },
  never: {
    reply: { done: { state: "done" }, deleted: { deleted: { not: null } } },
    delete: { open: { state: { not: "done" } } },
  },
  inside: { workspace: "workspace", channel: "channel" },
  only: { note: { read: ["lead", "member"], write: ["lead"] } },
});

const payment = resource<Payment, Person>()({
  can: ["read", "refund", "approve"],
  roles: {
    owner: "everything",
    admin: {
      read: "always",
      refund: { amount: { gte: 1, lte: my("refunds") } },
      approve: { approvedBy: null },
    },
  },
  never: { approve: { own: { approvedBy: me } } },
  inside: { workspace: "workspace" },
});

export const resources = { workspace, channel, conversation, payment };

export const acme: Workspace = { id: "acme", owner: "ada" };

export const support: Channel = {
  id: "support",
  workspace: "acme",
  isArchived: false,
};

export const question: Conversation = {
  id: "c1",
  workspace: "acme",
  channel: "support",
  team: "north",
  assignee: null,
  state: "open",
  followers: [],
  note: "calls twice a day",
  deleted: null,
};
