import { Grant } from "src/Grant";
import { createTestGrant } from "src/mock/createTestGrant";
import { select } from "src/living/select";
import { createExplain } from "src/rights/createExplain";
import { every } from "src/rights/every";
import { question } from "src/rights/question";
import { resource } from "src/rules/resource";
import { resources } from "src/stories/inbox.fixture";
import type { Conversation } from "src/stories/inbox.fixture";
import { matrix } from "src/testing/matrix";
import type { Decision } from "src/types/Decision";
import type { DecisionOf } from "src/types/DecisionOf";
import type { HeldOf } from "src/types/HeldOf";
import { match } from "ts-pattern";

declare const conversation: Conversation;

const grant = new Grant({ resources });
const who = { id: "ada", teams: [] };
const rights = grant.with({ who, held: [] });

export const explain = (row: Conversation) =>
  match(rights.conversation.reply(row))
    .with({ status: "yes" }, () => "yes")
    .with({ status: "unknown", because: "rights" }, () => "wait")
    .with({ status: "unknown", because: "fields" }, ({ fields }) => fields[0])
    .with({ status: "no", because: "role" }, ({ needs }) => needs[0])
    .with({ status: "no", because: "row" }, () => "not yours")
    .with({ status: "no", because: "never", rule: "done" }, () => "done")
    .with({ status: "no", because: "never", rule: "deleted" }, () => "gone")
    .with({ status: "no", because: "field" }, ({ fields }) => fields[0])
    .exhaustive();

match(rights.conversation.reply(conversation))
  .with({ status: "yes" }, () => {})
  .with({ status: "unknown" }, () => {})
  .with({ status: "no", because: "role" }, () => {})
  .with({ status: "no", because: "row" }, () => {})
  .with({ status: "no", because: "never", rule: "done" }, () => {})
  .with({ status: "no", because: "field" }, () => {})
  // @ts-expect-error nobody explains the rule `deleted`
  .exhaustive();

match(rights.conversation.read(conversation))
  .with({ status: "yes" }, () => {})
  .with({ status: "unknown" }, () => {})
  // @ts-expect-error nothing forbids reading, so there is no `never` to explain
  .with({ status: "no", because: "never" }, () => {})
  .otherwise(() => {});

// There is no object yet, so a part of one is enough.
rights.conversation.create({ team: "north" });

/** A schema with an optional field gives `undefined`, and that is left out. */
export const createFrom = ({ team }: { team: string | undefined }) =>
  rights.conversation.create({ team });

// @ts-expect-error a part of an object could miss what `never` looks at
rights.conversation.reply({ id: "1" });

// @ts-expect-error there is no such action
rights.conversation.fly(conversation);

// @ts-expect-error there is no such resource
rights.team.read(conversation);

// @ts-expect-error a conversation has no colour
rights.conversation.reply(conversation, { fields: ["colour"] });

// @ts-expect-error whether the note is there depends on who asks
export const note: string = rights.conversation.pick(conversation).note;

export const state: "open" | "done" =
  rights.conversation.pick(conversation).state;

rights.channel.give("lead", "everywhere", { until: null });

// @ts-expect-error a payment has no lead
rights.payment.give("lead", "everywhere");

// @ts-expect-error an action that is nowhere in the code
rights.channel.give({ name: "x", can: ["channel.raed"] }, "everywhere");

const both = every(
  rights.conversation.reply(conversation),
  rights.payment.approve.ever(),
);

if (both.status === "no" && "because" in both && both.because === "never") {
  const rule: "done" | "deleted" = both.rule;

  explain({ ...conversation, note: rule });
}

const answers = [conversation].map((one) => rights.conversation.reply(one));

every(rights.conversation.reply(conversation), ...answers);

// @ts-expect-error this list may be empty, and then nobody was asked and it is a yes
every(...answers);

export const asked: Decision<"open", "owner" | "admin" | "lead" | "member"> =
  question(rights, "conversation.delete")(conversation);

// @ts-expect-error there is no such action, and nobody knows whether there is one behind a name from outside
question(rights, "conversation.fly")(conversation);

export const held: HeldOf<typeof resources>[] = [
  { role: "lead", on: { type: "channel", id: "support" } },
  { role: "member", on: "everywhere", until: 1 },
  // As a database says that it never ends.
  { role: "member", on: "everywhere", until: null },
  { role: { name: "Night", can: ["payment.read"] }, on: "everywhere" },
];

// @ts-expect-error a role that is nowhere in the code
held.push({ role: "laed", on: "everywhere" });

// @ts-expect-error an action that is nowhere in the code
held.push({ role: { name: "x", can: ["payment.raed"] }, on: "everywhere" });

// @ts-expect-error a place that nothing is inside of
held.push({ role: "lead", on: { type: "planet", id: "1" } });

// @ts-expect-error a `Date` does not survive JSON
held.push({ role: "lead", on: "everywhere", until: new Date(0) });

// It never leaves this process, so it may be a date here.
grant.with({
  who,
  held: [{ role: "lead", on: "everywhere", until: new Date(0) }],
});

grant.with({
  who,
  // @ts-expect-error a text is no moment, as JSON makes it of a `Date`
  held: [{ role: "lead", on: "everywhere", until: "2027-01-01" }],
});

rights.channel.give("lead", "everywhere", { until: new Date(0) });

/** What comes out is a number, whatever went in. */
export const end: number | undefined = grant.diagnostics.get().held[0]?.until;

// @ts-expect-error everybody is `anyone` already
held.push({ role: "anyone", on: "everywhere" });

// @ts-expect-error the rules look at `teams`
grant.with({ who: { id: "ada" }, held: [] });

const row = { id: "acme", owner: "ada" };

const nothing = {
  read: "role",
  rename: "role",
  invite: "role",
  leave: "role",
} satisfies { [action: string]: "role" };

matrix({
  grant,
  type: "workspace",
  row,
  who,
  // @ts-expect-error nobody decided what a member may
  expect: { nobody: nothing, owner: nothing, admin: nothing },
});

matrix({
  grant,
  type: "workspace",
  row,
  who,
  expect: {
    nobody: nothing,
    owner: nothing,
    admin: nothing,
    // @ts-expect-error reading is never forbidden
    member: { ...nothing, read: "never" },
  },
});

// @ts-expect-error the rules look at `teams`, so a test needs somebody who has some
createTestGrant(resources);

const { become } = createTestGrant(resources, { who });

// @ts-expect-error there is no such role
export const wrong = become({ role: "boss of all", on: "everywhere" });

// @ts-expect-error a row without an `id` is on no place
resource<{ name: string }>();

const read = rights.workspace.read(row);

if (read.status === "no") {
  // @ts-expect-error nothing forbids reading, so nobody has to explain it
  const because: "never" = read.because;

  explain({ ...conversation, note: because });
}

/** One answer as a value of its own keeps every reason. */
export const watched = select(grant.rights, ({ conversation: ask }) =>
  ask.delete(conversation),
);

export const asWell: Decision<"open", "owner" | "admin" | "lead" | "member"> =
  watched.get();

// @ts-expect-error there is no such action
select(grant.rights, ({ conversation: ask }) => ask.fly(conversation));

export const heard = new Grant({
  resources,
  // What a reporter gives back is nobody's business, and it may take its time.
  onError: async (error) => `${error}`,
});

const reasons = {
  rights: () => "One moment",
  fields: ({ fields }: { fields: string[] }) => fields.join(),
  row: () => "Not yours",
  field: ({ fields }: { fields: string[] }) => fields.join(),
};

const never = {
  last: () => "Somebody has to stay",
  done: () => "It is done",
  deleted: () => "It is gone",
  open: () => "Finish it first",
  own: () => "Not your own",
};

const say = createExplain<typeof resources>({
  ...reasons,
  role: ({ needs }) => {
    const [name]: ("owner" | "admin" | "lead" | "member")[] = needs;

    return `Only for ${name}`;
  },
  never,
});

/** One of any action, for a button of your own. */
const anyReason: DecisionOf<typeof resources> =
  rights.conversation.reply(conversation);

/** The answer of every action fits, also of one that nothing forbids. */
export const said: string[] = [
  say(rights.conversation.reply(conversation)),
  say(rights.workspace.read(row)),
  say(anyReason),
];

const { own: _, ...others } = never;

createExplain<typeof resources>({
  ...reasons,
  role: () => "",
  // @ts-expect-error nobody has words for the rule `own`
  never: others,
});

// @ts-expect-error nobody has words for somebody without a role
createExplain<typeof resources>({ ...reasons, never });

createExplain<typeof resources>({
  ...reasons,
  role: () => "",
  // @ts-expect-error a rule that is nowhere in the code
  never: { ...never, dnoe: () => "" },
});

// @ts-expect-error what `give` says has reasons of its own
say(rights.channel.give("lead", "everywhere"));
