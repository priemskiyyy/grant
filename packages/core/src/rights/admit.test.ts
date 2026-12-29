import { GrantError } from "src/errors/GrantError";
import { Grant } from "src/Grant";
import { admit } from "src/rights/admit";
import { question, resources } from "src/stories/inbox.fixture";
import type { Conversation, Payment } from "src/stories/inbox.fixture";
import type { Answer } from "src/types/Answer";
import type { Held } from "src/types/Held";
import type { Outcome } from "src/types/Outcome";
import { expect, test } from "vitest";

const grant = new Grant({ resources });

const enter = (...held: Held[]): Outcome<typeof resources> => ({
  status: "ok",
  rights: grant.with({ who: { id: "ada", teams: ["north"] }, held }),
});

const support: Held["on"] = { type: "channel", id: "support" };
const lead = enter({ role: "lead", on: support });
const member = enter({ role: "member", on: support });
const stranger = enter();

test("yes, with the object and the rights that were asked", () => {
  const answer = admit(lead, { action: "conversation.reply", row: question });

  expect(answer).toEqual({ ...lead, status: "yes", row: question });
});

test("a server that knows no rights says neither yes nor no", () => {
  const nobodyKnows: Outcome<typeof resources>[] = [
    { status: "unavailable", error: new Error("down") },
    { status: "ok", rights: grant.blank() },
  ];

  for (const outcome of nobodyKnows) {
    expect(
      admit(outcome, { action: "conversation.reply", row: question }),
    ).toEqual({ status: "unavailable" });
  }
});

test("not there and not to be seen are the same", () => {
  const action = "conversation.delete";
  const refusal = { status: "notFound" };

  expect(admit(stranger, { action, row: question })).toEqual(refusal);
  expect(admit(stranger, { action, row: null })).toEqual(refusal);
  expect(admit(lead, { action, row: undefined })).toEqual(refusal);
  expect(
    admit(stranger, { action: "conversation.read", row: question }),
  ).toEqual(refusal);
});

test("who may see it hears why, without the roles that could", () => {
  const theirs: Conversation = { ...question, assignee: "bob" };

  expect(
    admit(member, { action: "conversation.assign", row: question }),
  ).toEqual({ status: "forbidden", because: "role" });
  expect(admit(member, { action: "conversation.reply", row: theirs })).toEqual({
    status: "forbidden",
    because: "row",
  });
  expect(
    admit(lead, {
      action: "conversation.reply",
      row: { ...question, state: "done" },
    }),
  ).toEqual({ status: "forbidden", because: "never", rule: "done" });
});

test("nobody hides what does not exist yet", () => {
  expect(
    admit(stranger, { action: "conversation.create", row: question }),
  ).toEqual({ status: "forbidden", because: "role" });
});

test("a change needs the fields, and a yes before and after it", () => {
  const change = (outcome: typeof lead, changes: Partial<Conversation>) =>
    admit(outcome, { action: "conversation.reply", row: question, changes });

  expect(change(lead, { note: "x", state: "open" })).toMatchObject({
    status: "yes",
  });
  expect(change(member, { note: "x" })).toEqual({
    status: "forbidden",
    because: "field",
    fields: ["note"],
  });
  // Out of the channel in which they are a lead.
  expect(change(lead, { channel: "sales" })).toEqual({
    status: "forbidden",
    because: "role",
  });
  // From where they have no rights into where they have some.
  expect(
    admit(lead, {
      action: "conversation.reply",
      row: { ...question, channel: "sales" },
      changes: { channel: "support" },
    }),
  ).toEqual({ status: "notFound" });
});

test("a field that was left out changes nothing", () => {
  const changes: Partial<Conversation> = { state: "open" };

  Reflect.set(changes, "note", undefined);
  Reflect.set(changes, "team", undefined);

  expect(
    admit(member, { action: "conversation.reply", row: question, changes }),
  ).toMatchObject({ status: "yes" });
});

test("half an object is a mistake of the server, whatever the answer would be", () => {
  const admin = enter({ role: "admin", on: "everywhere" });

  const half: Payment = {
    id: "p1",
    workspace: "acme",
    amount: 5,
    approvedBy: null,
  };

  Reflect.deleteProperty(half, "approvedBy");

  expect(() => admit(admin, { action: "payment.approve", row: half })).toThrow(
    GrantError,
  );

  const deaf: Conversation = { ...question, state: "done" };

  Reflect.deleteProperty(deaf, "followers");

  // The action needs less than reading does.
  expect(() =>
    admit(lead, { action: "conversation.reply", row: deaf }),
  ).toThrow(
    'Grant: "conversation.read" looks at "followers", and the object came without it, or with something else in it.',
  );
});

test("a name that no rule has is a mistake of the server", () => {
  const attempt = { action: "conversation.fly", row: question };

  expect(() => {
    Reflect.apply(admit, undefined, [lead, attempt]);
  }).toThrow('Grant: there is no action "conversation.fly".');
});

test("a question is asked once, and reading only when somebody may not", () => {
  const heard: string[] = [];

  const stop = grant.answers.subscribe(({ action }: Answer) => {
    heard.push(action);
  });

  admit(lead, { action: "conversation.reply", row: question });
  admit(stranger, { action: "conversation.read", row: question });
  admit(member, { action: "conversation.assign", row: question });
  stop();

  expect(heard).toEqual([
    "conversation.reply",
    "conversation.read",
    "conversation.assign",
    "conversation.read",
  ]);
});
