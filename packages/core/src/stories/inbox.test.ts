import { Grant } from "src/Grant";
import { createTestGrant } from "src/mock/createTestGrant";
import { every } from "src/rights/every";
import { some } from "src/rights/some";
import { acme, question, resources, support } from "src/stories/inbox.fixture";
import type { Conversation } from "src/stories/inbox.fixture";
import type { Held } from "src/types/Held";
import type { HeldOf } from "src/types/HeldOf";
import { describe, expect, test } from "vitest";

const grant = new Grant({ resources });

const as = (
  role: string,
  {
    id = "bob",
    on = "everywhere",
    teams = ["north"],
  }: {
    id?: string;
    on?: Held["on"];
    teams?: string[];
  } = {},
) => grant.with({ who: { id, teams }, held: [{ role, on }] });

const YES = { status: "yes" };

describe("the answers", () => {
  test("a role that is not there, or not here", () => {
    expect(as("admin").workspace.rename(acme)).toEqual(YES);
    expect(as("member").workspace.rename(acme)).toEqual({
      status: "no",
      because: "role",
      needs: ["owner", "admin"],
    });

    const elsewhere = as("admin", { on: { type: "workspace", id: "other" } });

    expect(elsewhere.workspace.rename(acme)).toMatchObject({ because: "role" });
    expect(elsewhere.conversation.read(question)).toMatchObject({
      because: "role",
    });
  });

  test("a condition of the role that does not hold", () => {
    expect(as("member").conversation.reply(question)).toEqual(YES);
    expect(
      as("member", { teams: ["south"] }).conversation.reply(question),
    ).toEqual({ status: "no", because: "row" });
  });

  test("a rule for everybody, also for the owner", () => {
    const done: Conversation = { ...question, state: "done" };

    expect(as("owner").conversation.reply(done)).toEqual({
      status: "no",
      because: "never",
      rule: "done",
    });
    expect(
      as("owner").conversation.reply({ ...question, deleted: new Date(0) }),
    ).toEqual({ status: "no", because: "never", rule: "deleted" });
    expect(as("owner", { id: "ada" }).workspace.leave(acme)).toMatchObject({
      rule: "last",
    });
    expect(as("owner").workspace.leave(acme)).toEqual(YES);
  });

  test("one field that somebody else writes", () => {
    const member = as("member").conversation;

    expect(member.reply(question, { fields: ["assignee"] })).toEqual(YES);
    expect(member.reply(question, { fields: ["assignee", "note"] })).toEqual({
      status: "no",
      because: "field",
      fields: ["note"],
    });
    expect(member.fields(question)).toMatchObject({
      note: "read",
      assignee: "write",
    });
    expect(member.pick(question)).toEqual(question);

    const { note, ...open } = question;
    const stranger = grant.with({ who: null, held: [] }).conversation;

    expect(stranger.pick(question)).toEqual(open);
    expect(stranger.fields(question).note).toBe("hidden");
    // The server left it out, and the form still has to know.
    expect(note).toBeDefined();
    expect(Reflect.apply(stranger.fields, null, [open])).toHaveProperty(
      "note",
      "hidden",
    );
  });

  test("a range, and a limit of the person that nobody loaded", () => {
    const payment = {
      id: "p",
      workspace: "acme",
      amount: 40,
      approvedBy: null,
    };

    const held: Held[] = [{ role: "admin", on: "everywhere" }];
    const who = { id: "bob", teams: [] };
    const small = grant.with({ who: { ...who, refunds: 50 }, held }).payment;

    expect(small.refund(payment)).toEqual(YES);
    expect(small.refund({ ...payment, amount: 51 })).toMatchObject({
      because: "row",
    });
    expect(small.refund({ ...payment, amount: 0 })).toMatchObject({
      because: "row",
    });
    expect(grant.with({ who, held }).payment.refund(payment)).toMatchObject({
      because: "row",
    });
    expect(grant.with({ who, held }).payment.refund.ever()).toEqual({
      status: "no",
    });
  });

  test("something new has no fields yet, and what is missing gives nothing", () => {
    const here = as("member", { on: { type: "channel", id: "support" } });

    expect(here.conversation.create({ channel: "support" })).toEqual(YES);
    expect(here.conversation.create({ channel: "sales" })).toMatchObject({
      because: "role",
    });
    expect(here.conversation.create({})).toMatchObject({ because: "role" });
    expect(here.conversation.create({ channel: undefined })).toMatchObject({
      because: "role",
    });
  });

  test("a role on one channel makes no new channels, whatever id the new one brings", () => {
    const here = as("admin", { on: { type: "channel", id: "support" } });
    const again = { id: "support", workspace: "acme" };

    expect(here.channel.change.ever()).toEqual({ status: "yes" });
    expect(here.channel.create.ever()).toEqual({ status: "no" });
    expect(here.channel.create(again)).toMatchObject({ because: "role" });
    expect(here.channel.create.why(again).roles).toMatchObject([
      { role: "admin", says: "another place" },
    ]);
    expect(as("admin").channel.create(again)).toEqual(YES);
  });

  test("several answers in one", () => {
    const member = as("member").conversation;
    const reply = member.reply(question);
    const drop = member.delete(question);
    const unknown = grant.blank().conversation.reply(question);

    expect(every(reply, unknown, drop)).toBe(drop);
    expect(every(reply, unknown)).toBe(unknown);
    expect(every(reply, reply)).toEqual(YES);
    expect(every()).toEqual(YES);
    expect(some(drop, unknown, reply)).toBe(reply);
    expect(some(drop, unknown)).toBe(unknown);
    expect(some(drop, drop)).toBe(drop);
  });
});

describe("what has to fit", () => {
  test("a role that a customer builds", () => {
    const night: HeldOf<typeof resources>["role"] = {
      name: "Night shift",
      can: ["conversation.read", "conversation.reply"],
    };

    const rights = grant.with({
      who: { id: "bob", teams: [] },
      held: [{ role: night, on: { type: "workspace", id: "acme" } }],
    }).conversation;

    expect(rights.reply(question)).toEqual(YES);
    expect(rights.reply({ ...question, state: "done" })).toMatchObject({
      rule: "done",
    });
    expect(rights.assign(question)).toMatchObject({ because: "role" });
    // Nobody ticked a box for the note, so the role does not show it.
    expect(rights.pick(question)).not.toHaveProperty("note");
    expect(grant.list().map(({ type }) => type)).toEqual([
      "workspace",
      "channel",
      "conversation",
      "payment",
    ]);
    expect(grant.list()[0]).toEqual({
      type: "workspace",
      can: ["read", "rename", "invite", "leave"],
      roles: ["owner", "admin", "member"],
    });
  });

  test("a role for one channel", () => {
    const lead = as("lead", { on: { type: "channel", id: "support" } });

    expect(lead.channel.change(support)).toEqual(YES);
    expect(lead.conversation.assign(question)).toEqual(YES);
    expect(
      lead.conversation.assign({ ...question, channel: "sales" }),
    ).toMatchObject({ because: "role" });
    expect(
      every(lead.channel.invite(support), lead.channel.give("lead", support)),
    ).toEqual(YES);
    expect(lead.channel.give("admin", support)).toMatchObject({
      because: "more than yours",
      actions: ["channel.create", "conversation.delete"],
    });
  });

  test("rights that change while the app is open", async () => {
    const { grant: living, become } = createTestGrant(resources, {
      who: { id: "bob", teams: [] },
    });

    const heard: string[] = [];

    living.rights.subscribe(() => {
      heard.push(living.rights.get().channel.change(support).status);
    });
    await become({ role: "lead", on: { type: "channel", id: "support" } });
    await become({ role: "member", on: "everywhere" });

    expect(heard).toEqual(["unknown", "yes", "no"]);
  });

  test("an old app that does not know a new action, and an old role in the database", () => {
    const held: Held[] = [
      {
        role: { name: "New", can: ["conversation.read", "conversation.merge"] },
        on: "everywhere",
      },
      { role: "auditor", on: { type: "planet", id: "1" } },
    ];

    const rights = grant.with({ who: { id: "bob", teams: [] }, held });

    expect(rights.conversation.read(question)).toEqual(YES);
    expect(rights.conversation.reply(question)).toMatchObject({
      because: "role",
    });
    expect(grant.unknown(held)).toEqual([
      "conversation.merge",
      "auditor",
      "planet",
    ]);
  });
});
