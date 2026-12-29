import { assert, choice, expect, host, test } from "@anomaly/tear/mbt";
import type { Choice } from "@anomaly/tear/mbt";
import { createOffice, FOLDER } from "src/laws/office.fixture";

// The oracle plays one thing after the other. Here somebody does the next thing in the middle of the one before: whoever hears of a change, or that a load or a line is stopped, signs out, signs somebody else in, or loads again.

type Who = "ada" | "bob" | null;

type News = "rights" | "status" | "diagnostics" | "load" | "line";

type Doing = { op: "start"; who: Who } | { op: "refresh" } | { op: "dispose" };

type Act =
  | Doing
  /** The next time that something is heard, this is done at once. */
  | { op: "when heard"; of: News; then: Doing }
  | { op: "load"; how: "answer" | "fail"; at: number }
  | { op: "change"; who: "ada" | "bob"; role: "editor" | "viewer" };

type App = ReturnType<typeof createOffice> & {
  /** Who was named last, also from inside of a listener. */
  said: Who | "nobody";
};

type Snapshot = {
  said: string | null;
  who: string | null;
  status: string;
  rename: string;
  /** Whose rights the answers are about. */
  asked: string | null;
  listening: string[];
  wanted: string[];
};

const settle = () =>
  new Promise((resolve) => {
    setImmediate(resolve);
  });

const PEOPLE = ["ada", "bob"] satisfies Who[];

const NEWS: News[] = ["rights", "status", "diagnostics", "load", "line"];

const DOINGS: Doing[] = [
  { op: "start", who: "ada" },
  { op: "start", who: "bob" },
  { op: "start", who: null },
  { op: "refresh" },
  { op: "dispose" },
];

const perform = (app: App, doing: Doing) => {
  const { grant } = app;

  if (doing.op === "start") {
    app.said = doing.who;
    grant.start({ who: doing.who }).catch(() => {});

    return;
  }

  if (doing.op === "refresh") {
    grant.refresh().catch(() => {});

    return;
  }

  app.said = "nobody";
  grant.dispose();
};

const act = async (app: App, action: Act) => {
  const { grant, loads } = app;

  if (action.op === "when heard") {
    const { of, then } = action;

    const react = () => {
      stop();
      perform(app, then);
    };

    const stop =
      of === "load" || of === "line"
        ? app.stopped.subscribe((what) => {
            if (what === of) {
              react();
            }
          })
        : grant[of].subscribe(react);

    return;
  }

  if (action.op === "load") {
    loads[action.at]?.[action.how]();

    return;
  }

  if (action.op === "change") {
    app.change(action.who, { role: action.role, isHeard: true });

    return;
  }

  perform(app, action);
};

const phone = host<App, Act, null, Snapshot>({
  open: async () => ({ ...createOffice(() => 0), said: "nobody" }),
  act: async (app, action) => {
    await act(app, action);
    await settle();

    return null;
  },
  observe: ({ grant, said, loads, listeners }) => ({
    said,
    who: grant.diagnostics.get().who,
    status: grant.status.get().status,
    rename: grant.rights.get().folder.rename(FOLDER).status,
    asked: grant.rights.get().folder.rename.why(FOLDER).who,
    listening: [...listeners.keys()],
    wanted: loads.flatMap(({ who, signal }) => {
      if (signal.aborted) {
        return [];
      }

      return [who];
    }),
  }),
  close: ({ grant }) => grant.dispose(),
});

const listChoices = ({ loads }: App): Choice<Act>[] => [
  ...DOINGS.map((doing) => choice<Act>(doing)),
  ...DOINGS.flatMap((then) =>
    NEWS.map((of) => choice<Act>({ op: "when heard", of, then })),
  ),
  ...loads.flatMap((_, at) => [
    choice<Act>({ op: "load", how: "answer", at }, 6),
    choice<Act>({ op: "load", how: "fail", at }, 2),
  ]),
  ...PEOPLE.flatMap((who) => [
    choice<Act>({ op: "change", who, role: "editor" }),
    choice<Act>({ op: "change", who, role: "viewer" }),
  ]),
];

export default test<Act, null, { phone: typeof phone }>({
  id: "listeners",
  description:
    "Whoever hears of a change does the next thing at once. The last person who was named is the one who is there, nobody else is listened to or waited for, and nobody sees the rights of another one.",
  maxSteps: 30,
  hosts: { phone },
  cover: { "somebody is known": 5, "a load is waited for": 5 },
  state: () => null,
  choices: ({ apps }) => listChoices(apps.phone),
  act: ({ hosts }, action) => {
    hosts.phone.send(action);
  },
  check: (world) => {
    const { said, who, status, rename, asked, listening, wanted } =
      world.snapshots.phone;

    const isSomebody = said === "ada" || said === "bob";

    expect(who, "the-last-one-named-is-there").toEqual(
      isSomebody ? said : null,
    );
    expect(listening, "one-is-listened-to").toEqual(isSomebody ? [said] : []);
    assert(
      wanted.every((one) => one === said),
      "nobody-waits-for-another-one",
      `${said} is there, and loads run for ${wanted.join(", ")}`,
    );
    // An older load may still run after the newest one has answered.
    assert(
      status !== "loading" || wanted.length > 0,
      "it-loads-while-it-says-so",
      "it says loading, and no load runs",
    );

    expect(asked, "nobody-sees-the-rights-of-another-one").toEqual(
      isSomebody && rename !== "unknown" ? said : null,
    );

    if (said === "nobody") {
      expect(rename, "nobody-is-known").toEqual("unknown");
    }

    if (said === null) {
      expect(rename, "a-guest-is-known").toEqual("no");
    }

    if (isSomebody && rename !== "unknown") {
      world.collect("somebody is known");
    }

    if (wanted.length > 0) {
      world.collect("a load is waited for");
    }
  },
});
