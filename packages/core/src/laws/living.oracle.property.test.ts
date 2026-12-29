import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation } from "@tanstack/oracles";
import fc from "fast-check";
import { foldDays } from "src/laws/foldDays.fixture";
import type { Moment, Step } from "src/laws/foldDays.fixture";
import { createOffice, FOLDER } from "src/laws/office.fixture";
import { RUNS } from "src/laws/runs.fixture";
import { afterEach, beforeEach, vi } from "vitest";

/*
 * What one person may do, while roles change, loads overtake each other, the network fails and somebody else signs in.
 *
 *   start ada                         // -> unknown
 *   ..., it answers                   // -> what she may do
 *   ..., a role is taken, heard       // -> still what was known, and loading
 *   ..., the first of two answers last // -> not heard, because the second one is newer
 *   ..., start bob                    // -> unknown at once, and nobody waits for the load of ada
 *   ..., it fails                     // -> what was known, and it asks again after 1, 2, 4 ... seconds
 *   ..., the role ends                // -> gone without a load
 *   start ada, with rights of the page // -> what they say at once, until a newer answer comes
 *
 * How the oracle knows: `foldDays` keeps every answer and takes the newest one.
 *
 * Not here: a listener that starts somebody else in the middle of a change (Grant.test.ts).
 */

const LAWS = {
  rights:
    "Law 5 and 6: the newest answer for this person is what they may do, a failure takes nothing away and gives nothing, and a role ends by itself",
  status: "The status speaks of the newest load",
  isNew:
    "A new object comes exactly when something changed, so no screen draws itself for nothing",
  line: "What nobody waits for any more is stopped, and a failed load is asked again",
} satisfies { [name: string]: string };

const DAY = 86_400_000;

const person = fc.constantFrom<("ada" | "bob")[]>("ada", "ada", "ada", "bob");

const steps: fc.Arbitrary<Step> = fc.oneof(
  {
    weight: 5,
    arbitrary: fc.record({
      op: fc.constant("start"),
      who: fc.oneof(person, fc.constant(null)),
      brings: fc.constantFrom("nothing", "nothing", "old", "new"),
    }),
  },
  { weight: 3, arbitrary: fc.record({ op: fc.constant("refresh") }) },
  { weight: 1, arbitrary: fc.record({ op: fc.constant("dispose") }) },
  {
    weight: 6,
    arbitrary: fc.record({
      op: fc.constant("change"),
      who: person,
      role: fc.constantFrom("editor", "viewer", null),
      // The third one is longer than a timer of JavaScript can wait.
      lasts: fc.constantFrom(null, null, 1_000, 60 * DAY),
      isHeard: fc.boolean(),
    }),
  },
  {
    weight: 12,
    arbitrary: fc.record({
      op: fc.constant("load"),
      at: fc.nat(3),
      how: fc.constantFrom(
        "answers",
        "answers",
        "answers",
        "fails",
        "is spoiled",
      ),
    }),
  },
  {
    weight: 4,
    arbitrary: fc.record({
      op: fc.constant("wait"),
      time: fc.constantFrom(1, 999, 1_000, 1_999, 60_000, 60 * DAY - 1),
    }),
  },
);

const start = (
  who: "ada" | "bob" | null,
  brings: "nothing" | "old" | "new" = "nothing",
): Step => ({ op: "start", who, brings });

const load = (
  how: "answers" | "is spoiled" | "fails" = "answers",
  at = 0,
): Step => ({ op: "load", at, how });

const give = (
  role: "editor" | "viewer" | null,
  lasts: number | null = null,
): Step => ({ op: "change", who: "ada", role, lasts, isHeard: true });

const wait = (time: number): Step => ({ op: "wait", time });

/** Changes the last observation in which `from` stands, as if Grant had shown something else. */
const corruptLast =
  (from: string, to: string) =>
  (trace: Iterable<Observation, unknown, unknown>) => {
    const seen = [...trace];

    const at = seen
      .map(({ value }) => JSON.stringify(value).includes(from))
      .lastIndexOf(true);

    if (at === -1) {
      return undefined;
    }

    return seen.map((one, index) => {
      if (index !== at) {
        return one;
      }

      const value: unknown = JSON.parse(
        JSON.stringify(one.value).replace(from, to),
      );

      return { ...one, value };
    });
  };

const settle = () => vi.advanceTimersByTimeAsync(0);

const live = async (days: Step[]): Promise<Moment[]> => {
  const { grant, loads, change, remember } = createOffice(() => Date.now());
  const moments: Moment[] = [];
  const waiting: Promise<void>[] = [];
  let shown: unknown = grant.rights.get();
  let heard = 0;

  grant.rights.subscribe(() => {
    heard += 1;
  });

  const play = async (step: Step) => {
    if (step.op === "start") {
      const { who, brings } = step;

      waiting.push(
        grant.start({
          who,
          ...(who !== null &&
            brings !== "nothing" && { loaded: remember(who, brings) }),
        }),
      );
    }

    if (step.op === "refresh") {
      waiting.push(grant.refresh());
    }

    if (step.op === "dispose") {
      grant.dispose();
    }

    if (step.op === "change") {
      change(step.who, {
        role: step.role,
        isHeard: step.isHeard,
        ...(step.lasts !== null && { until: Date.now() + step.lasts }),
      });
    }

    if (step.op === "load") {
      const one = loads[step.at % Math.max(loads.length, 1)];

      const run = {
        answers: one?.answer,
        "is spoiled": one?.spoil,
        fails: one?.fail,
      };

      run[step.how]?.();
    }

    if (step.op === "wait") {
      await vi.advanceTimersByTimeAsync(step.time);
    }

    await settle();
  };

  for (const step of days) {
    await play(step);

    const rights = grant.rights.get();
    const status = grant.status.get();

    // Whoever listens hears it exactly when there is something new.
    const isNew = rights !== shown;

    if (isNew !== heard > 0) {
      throw new Error(`A new object: ${isNew}, and heard ${heard} times.`);
    }

    moments.push({
      read: rights.folder.read(FOLDER).status,
      rename: rights.folder.rename(FOLDER).status,
      status:
        status.status === "failed" && status.hasRights
          ? "failed, and it shows what was known"
          : status.status,
      isNew,
      line: loads.map(
        ({ who, signal }) => `${who}${signal.aborted ? ", for nobody" : ""}`,
      ),
    });
    shown = rights;
    heard = 0;
  }

  // Whatever happened, nobody waits for ever, and nothing was thrown.
  grant.dispose();
  [...loads].forEach(({ fail }) => fail());
  await Promise.all(waiting);

  return moments;
};

const STATES: { name: string; isReached: (moment: Moment) => boolean }[] = [
  { name: "allowed", isReached: ({ rename }) => rename === "yes" },
  { name: "refused", isReached: ({ rename }) => rename === "no" },
  { name: "unknown", isReached: ({ rename }) => rename === "unknown" },
  {
    name: "failed with rights",
    isReached: ({ status }) => status.startsWith("failed, and"),
  },
  {
    name: "failed without rights",
    isReached: ({ status }) => status === "failed",
  },
  { name: "two loads at once", isReached: ({ line }) => line.length > 1 },
  {
    name: "a load of somebody who is gone",
    isReached: ({ line }) => line.some((one) => one.endsWith("for nobody")),
  },
];

const ASPECTS = [
  {
    name: "rights",
    pick: ({ read, rename }: Moment) => ({ read, rename }),
  },
  { name: "status", pick: ({ status }: Moment) => status },
  { name: "isNew", pick: ({ isNew }: Moment) => isNew },
  { name: "line", pick: ({ line }: Moment) => line },
] satisfies { name: keyof typeof LAWS; pick: (moment: Moment) => unknown }[];

beforeEach(() => {
  vi.useFakeTimers({ now: 0 });
});

afterEach(() => {
  vi.useRealTimers();
});

oracleProperty({
  id: "grant/living",
  law: {
    statement: `${Object.values(LAWS).join(". ")}.`,
    authority: "docs/index.md, promises 5 and 6",
    limits: "One thing happens after the other.",
  },
  owns: [
    "src/Grant.ts",
    "src/living/createStore.ts",
    "src/living/wait.ts",
    "src/living/getPatience.ts",
    "src/living/isSame.ts",
    "src/living/readAnswer.ts",
  ],
  histories: {
    arbitrary: fc.array(steps, { maxLength: 30, size: "max" }),
    runs: RUNS / 2,
    fixedSeeds: [20_270_101],
    states: STATES.map(({ name }) => name),
    constructed: [
      {
        name: "the older answer comes last",
        enters: ["allowed", "refused", "two loads at once"],
        build: () => [
          start("ada"),
          load(),
          { op: "refresh" },
          give("viewer"),
          load("answers", 1),
          load(),
        ],
      },
      {
        name: "bob comes while ada is loaded",
        enters: ["a load of somebody who is gone", "unknown"],
        build: () => [
          give("editor"),
          start("ada"),
          load(),
          { op: "refresh" },
          start("bob"),
          load("answers", 1),
          load(),
        ],
      },
      {
        name: "the network is gone for a while",
        enters: ["failed with rights", "failed without rights", "allowed"],
        build: () => [
          give("editor"),
          start("ada"),
          load("fails"),
          wait(1_000),
          load("is spoiled"),
          wait(1_999),
          wait(1),
          load(),
          { op: "refresh" },
          load("fails"),
        ],
      },
      {
        name: "the phone kept what was true yesterday, and is offline",
        enters: ["allowed", "refused", "failed with rights"],
        build: () => [
          give("viewer"),
          start("ada", "old"),
          load("fails"),
          wait(1_000),
          load(),
          start("ada", "old"),
        ],
      },
      {
        name: "the page brings a role that ends",
        enters: ["allowed", "refused"],
        build: () => [give("editor", 1_000), start("ada", "new"), wait(1_000)],
      },
      {
        name: "a role for two months",
        enters: ["allowed", "refused"],
        build: () => [
          give("editor", 60 * DAY),
          start("ada"),
          load(),
          wait(60 * DAY - 1),
          wait(1),
        ],
      },
    ],
  },
  resolve: (days) => days,
  model: foldDays,
  reached: (_days, _trace, moments) =>
    STATES.flatMap(({ name, isReached }) => {
      if (!moments.some(isReached)) {
        return [];
      }

      return [name];
    }),
  driver: async (days, observe) => {
    for (const moment of await live(days)) {
      for (const { name, pick } of ASPECTS) {
        observe(name, pick(moment));
      }
    }
  },
  check: (_days, trace, moments) => {
    const seen = [...trace];

    for (const [at, moment] of moments.entries()) {
      for (const [index, { name, pick }] of ASPECTS.entries()) {
        const verdict = differs(
          `${name} ${at}`,
          LAWS[name],
          seen[at * ASPECTS.length + index]?.value ?? "nothing",
          pick(moment),
        );

        if (verdict !== undefined) {
          return verdict;
        }
      }
    }

    return pass;
  },
  calibrations: [
    {
      name: "an old answer gives a role back",
      law: LAWS.rights,
      history: { constructed: "the older answer comes last" },
      corrupt: corruptLast('"rename":"no"', '"rename":"yes"'),
    },
    {
      name: "bob sees what ada may do",
      law: LAWS.rights,
      history: { constructed: "bob comes while ada is loaded" },
      corrupt: corruptLast('"rename":"unknown"', '"rename":"yes"'),
    },
    {
      name: "a failure takes a role away",
      law: LAWS.rights,
      history: { constructed: "the network is gone for a while" },
      corrupt: corruptLast('"rename":"yes"', '"rename":"unknown"'),
    },
    {
      name: "a failure says ready",
      law: LAWS.status,
      history: { constructed: "the network is gone for a while" },
      corrupt: corruptLast('"failed"', '"ready"'),
    },
  ],
});
