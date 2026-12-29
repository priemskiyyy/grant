import { createExplain } from "src/rights/createExplain";
import { resources } from "src/stories/inbox.fixture";
import type { Decision } from "src/types/Decision";
import { expect, test } from "vitest";

const create = () => {
  const speech = { language: "en" };

  const say = (english: string, german: string) => {
    if (speech.language === "en") {
      return english;
    }

    return german;
  };

  const explain = createExplain<typeof resources>({
    rights: () => say("One moment", "Einen Moment"),
    fields: ({ fields }) => `Nobody loaded ${fields.join(" and ")}`,
    role: ({ needs }) => `Only for ${needs.join(" or ")}`,
    row: () => "This one is not yours",
    field: ({ fields }) => `Not ${fields.join(" and ")}`,
    never: {
      last: () => "Somebody has to stay",
      done: () => say("It is done", "Es ist erledigt"),
      deleted: () => "It is gone",
      open: () => "Finish it first",
      own: () => "Not your own",
    },
  });

  return { speech, explain };
};

test.each<[string, Parameters<ReturnType<typeof create>["explain"]>[0]]>([
  ["", { status: "yes" }],
  ["One moment", { status: "unknown", because: "rights" }],
  [
    "Nobody loaded team and state",
    { status: "unknown", because: "fields", fields: ["team", "state"] },
  ],
  [
    "Only for lead or admin",
    { status: "no", because: "role", needs: ["lead", "admin"] },
  ],
  ["This one is not yours", { status: "no", because: "row" }],
  ["Not note", { status: "no", because: "field", fields: ["note"] }],
  ["It is done", { status: "no", because: "never", rule: "done" }],
  ["Not your own", { status: "no", because: "never", rule: "own" }],
])("%j", (text, decision) => {
  expect(create().explain(decision)).toBe(text);
});

test("a sentence is asked for each time, in the language of now", () => {
  const { speech, explain } = create();

  const done: Decision<"done", never> = {
    status: "no",
    because: "never",
    rule: "done",
  };

  expect(explain(done)).toBe("It is done");

  speech.language = "de";

  expect(explain(done)).toBe("Es ist erledigt");
});

test("without types, a rule that nobody gave words says its name, and breaks no button", () => {
  const { explain } = create();

  expect(
    Reflect.apply(explain, undefined, [
      { status: "no", because: "never", rule: "locked" },
    ]),
  ).toBe("never locked");
});
