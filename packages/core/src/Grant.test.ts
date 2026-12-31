import { runInNewContext } from "node:vm";
import { GrantError } from "src/errors/GrantError";
import { Grant } from "src/Grant";
import { FOLDER, resources } from "src/laws/office.fixture";
import { createMockAdapter } from "src/mock/createMockAdapter";
import { my } from "src/rules/my";
import { resource } from "src/rules/resource";
import type { Adapter } from "src/types/Adapter";
import type { Answer } from "src/types/Answer";
import type { Diagnostics } from "src/types/Diagnostics";
import type { Loaded } from "src/types/Loaded";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

type Rules = typeof resources;

const EDITOR: Loaded<Rules> = {
  who: { id: "ada" },
  held: [{ role: "editor", on: "everywhere" }],
};

const load: Adapter<Rules>["load"] = async () => ({ revision: 1, ...EDITOR });

const create = (adapter?: Adapter<Rules>) =>
  new Grant({ resources, ...(adapter !== undefined && { adapter }) });

const rename = (grant: Grant<Rules>) =>
  grant.rights.get().folder.rename(FOLDER).status;

beforeEach(() => {
  vi.useFakeTimers({ now: 0 });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("one person on a server", () => {
  test("a failure is no refusal", async () => {
    const error = new Error("down");
    const down = create({ load: () => Promise.reject(error) });

    expect(await down.for("ada")).toEqual({ status: "unavailable", error });

    const broken = create({
      load: () => {
        throw error;
      },
    });

    expect(await broken.for("ada")).toEqual({ status: "unavailable", error });
  });

  test("the adapter hears who is asked for, and that nobody waits any more", async () => {
    const ask = vi.fn(load);
    const controller = new AbortController();

    await create({ load: ask }).for("ada", { signal: controller.signal });

    expect(ask).toHaveBeenCalledWith({
      who: "ada",
      signal: controller.signal,
    });
  });

  test("a guest is known without asking", async () => {
    const outcome = await create().for(null);

    if (outcome.status !== "ok") {
      throw new Error("A guest is always known.");
    }

    expect(outcome.rights.folder.read(FOLDER)).toEqual({ status: "yes" });
    expect(outcome.rights.folder.rename(FOLDER)).toEqual({
      status: "no",
      because: "role",
      needs: ["editor"],
    });
  });

  test.each([
    ["for", (grant: Grant<Rules>) => grant.for("")],
    [
      "for",
      // A session that somebody forgot to put into the context.
      (grant: Grant<Rules>): unknown => Reflect.apply(grant.for, grant, []),
    ],
    ["start", (grant: Grant<Rules>) => grant.start({ who: "" })],
  ])("%s() without an id is a mistake and not a guest", async (_, run) => {
    await expect(run(create({ load }))).rejects.toThrow(GrantError);
    await expect(run(create({ load }))).rejects.toMatchObject({
      code: "not loaded",
    });
  });

  test("without an adapter there is nobody to ask", async () => {
    await expect(create().for("ada")).rejects.toMatchObject({
      code: "not loaded",
      message:
        "Grant: for() needs an `adapter` that loads the rights. Without one, use with().",
    });
  });
});

describe("what comes from outside", () => {
  const ANSWERS: [string, unknown][] = [
    ["nothing", undefined],
    ["no revision", { ...EDITOR }],
    ["a revision that is no number", { ...EDITOR, revision: NaN }],
    ["a revision as text", { ...EDITOR, revision: "1" }],
    ["nobody", { revision: 1, held: [] }],
    ["somebody without an id", { revision: 1, who: {}, held: [] }],
    ["somebody with an empty id", { revision: 1, who: { id: "" }, held: [] }],
    [
      "a fact that is an object",
      { revision: 1, who: { id: "a", team: {} }, held: [] },
    ],
    [
      "a list of facts with an object in it",
      { revision: 1, who: { id: "a", teams: [{}] }, held: [] },
    ],
    [
      "a list of facts with a hole in it",
      { revision: 1, who: { id: "a", teams: new Array(1) }, held: [] },
    ],
    ["no list", { revision: 1, who: null, held: {} }],
    ["something else in the list", { revision: 1, who: null, held: ["a"] }],
    [
      "a role without a place",
      { revision: 1, who: null, held: [{ role: "editor" }] },
    ],
    [
      "a role with another word for everywhere",
      { revision: 1, who: null, held: [{ role: "editor", on: "all" }] },
    ],
    [
      "a place without an id",
      { revision: 1, who: null, held: [{ role: "a", on: { type: "folder" } }] },
    ],
    [
      "a role that is a number",
      { revision: 1, who: null, held: [{ role: 1, on: "everywhere" }] },
    ],
    [
      "a built role without actions",
      {
        revision: 1,
        who: null,
        held: [{ role: { name: "a" }, on: "everywhere" }],
      },
    ],
    [
      "an end that is a text",
      {
        revision: 1,
        who: null,
        held: [{ role: "a", on: "everywhere", until: "2027-01-01" }],
      },
    ],
    [
      "an end that is no number",
      {
        revision: 1,
        who: null,
        held: [{ role: "a", on: "everywhere", until: NaN }],
      },
    ],
    [
      "an end that is a broken date",
      {
        revision: 1,
        who: null,
        held: [{ role: "a", on: "everywhere", until: new Date("soon") }],
      },
    ],
  ];

  const ask = (answer: unknown) => {
    const adapter: Adapter<Rules> = { load };

    Reflect.set(adapter, "load", async () => answer);

    return create(adapter).for("ada");
  };

  test.each(ANSWERS)("%s is not guessed", async (_, answer) => {
    expect(await ask(answer)).toMatchObject({
      status: "unavailable",
      error: { code: "bad rights" },
    });
  });

  test("what it says about each of them", async () => {
    const said = await Promise.all(
      ANSWERS.map(async ([name, answer]) => [name, await ask(answer)]),
    );

    expect(Object.fromEntries(said)).toMatchSnapshot();
  });

  test("an end that is null is none, as a database says it", async () => {
    const forever = { role: "editor", on: "everywhere" };

    const [one, other] = await Promise.all(
      [forever, { ...forever, until: null }].map((held) =>
        ask({ revision: 1, who: { id: "ada" }, held: [held] }),
      ),
    );

    if (one?.status !== "ok" || other?.status !== "ok") {
      throw new Error("Both were read.");
    }

    vi.setSystemTime(new Date("2100-01-01"));

    expect(other.rights.folder.rename(FOLDER)).toEqual({ status: "yes" });
    expect(other.rights.folder.rename.why(FOLDER)).toEqual(
      one.rights.folder.rename.why(FOLDER),
    );
  });

  test("an end that is a date is the same moment as its milliseconds", async () => {
    const end = new Date(1000);

    const grant = create({
      load: async () => ({
        revision: 1,
        who: { id: "ada" },
        held: [{ role: "editor", on: "everywhere", until: end }],
      }),
    });

    await grant.start({ who: "ada" });

    expect(grant.diagnostics.get().held).toEqual([
      { role: "editor", on: "everywhere", until: 1000 },
    ]);

    // Whoever changes the date afterwards changes no right.
    end.setTime(5000);
    expect(grant.rights.get().folder.rename(FOLDER)).toEqual({
      status: "yes",
    });

    vi.advanceTimersByTime(1000);

    expect(grant.rights.get().folder.rename(FOLDER)).toMatchObject({
      because: "role",
    });
  });

  test("an end that is a date of another realm is a date", async () => {
    const until: unknown = runInNewContext("new Date(1000)");
    const held = [{ role: "editor", on: "everywhere", until }];

    const answer = await ask({ revision: 1, who: { id: "ada" }, held });

    if (answer.status !== "ok") {
      throw new Error("It was read.");
    }

    expect(answer.rights.folder.rename(FOLDER).status).toBe("yes");
    vi.setSystemTime(1000);
    expect(answer.rights.folder.rename(FOLDER).status).toBe("no");
  });

  test("what is changed afterwards changes no right", () => {
    const can: "folder.rename"[] = [];
    const teams: string[] = [];
    const grant = create();

    const rights = grant.with({
      who: { id: "ada", teams },
      held: [{ role: { name: "Mine", can }, on: "everywhere" }],
    });

    can.push("folder.rename");

    expect(rights.folder.rename(FOLDER)).toMatchObject({ because: "role" });
  });
});

test("a guest with a role that ends is told when it does, and is written down like everybody else", async () => {
  const grant = create();
  const heard = vi.fn();

  await grant.start({
    who: null,
    loaded: {
      who: null,
      held: [{ role: "editor", on: "everywhere", until: 1000 }],
      revision: 3,
    },
  });
  grant.rights.subscribe(heard);

  expect(rename(grant)).toBe("yes");
  expect(grant.diagnostics.get()).toEqual({
    who: null,
    revision: 3,
    held: [{ role: "editor", on: "everywhere", until: 1000 }],
    status: { status: "ready" },
  });

  vi.advanceTimersByTime(1000);
  expect(heard).toHaveBeenCalledTimes(1);
  expect(rename(grant)).toBe("no");
});

test("a role that ended while the phone slept is told by the next answer, also when that one has nothing new", async () => {
  const answer: Loaded<Rules> = {
    who: { id: "ada" },
    held: [{ role: "editor", on: "everywhere", until: 1000 }],
  };

  let revision = 1;

  const grant = create({ load: async () => ({ revision, ...answer }) });

  await grant.start({ who: "ada" });

  const listener = vi.fn();

  grant.rights.subscribe(listener);
  expect(rename(grant)).toBe("yes");

  // The clock went on, and no timer went off.
  vi.setSystemTime(2000);
  revision = 2;
  await grant.refresh();

  expect(listener).toHaveBeenCalledTimes(1);
  expect(rename(grant)).toBe("no");

  revision = 3;
  await grant.refresh();

  expect(listener).toHaveBeenCalledTimes(1);
  grant.dispose();
});

test.each(["ready", "failed"])(
  "a role that ended while the phone slept is told as soon as it loads again, also when that is %s and brings nothing",
  async (outcome) => {
    let isOffline = false;

    const grant = create({
      load: async ({ who }) => {
        if (isOffline) {
          throw new Error("offline");
        }

        return {
          revision: 1,
          who: { id: who },
          held: [{ role: "editor", on: "everywhere", until: 1000 }],
        };
      },
    });

    await grant.start({ who: "ada" });

    const listener = vi.fn();

    grant.rights.subscribe(listener);
    isOffline = outcome === "failed";
    vi.setSystemTime(2000);
    await grant.refresh();
    await grant.refresh();

    expect(grant.status.get().status).toBe(outcome);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(rename(grant)).toBe("no");
    grant.dispose();
  },
);

test("a role that ended while the phone slept is told by an old answer of the app, too", async () => {
  const loaded: Loaded<Rules> & { revision: number } = {
    revision: 1,
    who: { id: "ada" },
    held: [{ role: "editor", on: "everywhere", until: 1000 }],
  };

  const grant = new Grant({ resources });

  await grant.start({ who: "ada", loaded });

  const listener = vi.fn();

  grant.rights.subscribe(listener);
  vi.setSystemTime(2000);
  await grant.start({ who: "ada", loaded });

  expect(listener).toHaveBeenCalledTimes(1);
  expect(rename(grant)).toBe("no");
  grant.dispose();
});

test("somebody who signed in in another tab brings no rights to this one", async () => {
  const roles = {
    ada: { revision: 1, held: [{ role: "viewer", on: "everywhere" }] },
    bob: { revision: 9, held: [{ role: "editor", on: "everywhere" }] },
  } satisfies {
    [who: string]: { revision: number; held: Loaded<Rules>["held"] };
  };

  // The browser sends one cookie for all tabs.
  let session: keyof typeof roles | null = "ada";

  const grant = create({
    load: async () => {
      if (session === null) {
        return { revision: 5, who: null, held: [] };
      }

      return { ...roles[session], who: { id: session } };
    },
  });

  // An app may ask with an email and get an id back.
  await grant.start({ who: "ada@example.com" });
  expect(grant.status.get()).toEqual({ status: "ready" });

  session = "bob";
  await grant.refresh();

  expect(rename(grant)).toBe("no");
  expect(grant.status.get()).toMatchObject({
    status: "failed",
    error: { code: "bad rights" },
    hasRights: true,
  });

  // A session that is over is no other person.
  session = null;
  await grant.refresh();
  expect(grant.status.get()).toEqual({ status: "ready" });

  session = "bob";
  await grant.refresh();
  expect(grant.status.get().status).toBe("failed");

  await grant.start({ who: "bob" });
  expect(rename(grant)).toBe("yes");
  grant.dispose();
});

test.each([
  ["a list", ["secret", "x"]],
  ["a list that nobody read, from Postgres", "{secret,x}"],
  ["a list that nobody read, as JSON", '["secret","x"]'],
  ["an empty one", "{}"],
  ["one with more than one line", "{secret,\n}"],
])("a never with a fact forbids when that is %s", (_, blocked) => {
  const grant = new Grant({
    resources: {
      order: resource<{ id: string; kind: string }>()({
        can: ["read"],
        roles: { clerk: "everything" },
        never: { read: { blocked: { kind: my("blocked") } } },
      }),
    },
  });

  const { order } = grant.with({
    // An id that looks like one is an id.
    who: { id: "{a}", blocked },
    held: [{ role: "clerk", on: "everywhere" }],
  });

  expect(order.read({ id: "1", kind: "secret" })).toEqual({
    status: "no",
    because: "never",
    rule: "blocked",
  });
});

test("an adapter that changes its own list changes nobody's rights behind their back", async () => {
  const teams = ["support"];

  const grant = new Grant({
    resources: {
      folder: resource<{ id: string; team: string }>()({
        can: ["rename"],
        roles: { editor: { rename: { team: my("teams") } } },
      }),
    },
    adapter: {
      load: async ({ who }) => ({
        who: { id: who, teams },
        held: [{ role: "editor", on: "everywhere" }],
        revision: 3 - teams.length,
      }),
    },
  });

  const ask = () =>
    grant.rights.get().folder.rename({ id: "f", team: "support" });

  await grant.start({ who: "ada" });
  expect(ask()).toEqual({ status: "yes" });

  teams.pop();
  await grant.refresh();
  expect(ask()).toEqual({ status: "no", because: "row" });
});

test("why() asks the clock once, so it does not contradict itself at the end of a role", () => {
  let now = 0;

  const grant = new Grant({
    resources,
    now: () => {
      now += 1;

      return now;
    },
  });

  const { decision, roles } = grant
    .with({
      who: { id: "ada" },
      held: [{ role: "editor", on: "everywhere", until: 2 }],
    })
    .folder.rename.why(FOLDER);

  expect(decision).toEqual({ status: "yes" });
  expect(roles.map(({ role, says }) => `${role} ${says}`)).toEqual([
    "editor yes",
    "anyone not this action",
  ]);
});

describe("in the middle of a change", () => {
  test("whoever is taken away by a listener before them hears no answer either", () => {
    const grant = create();
    const heard: string[] = [];

    grant.answers.subscribe(() => {
      heard.push("first");
      stop();
    });

    const stop = grant.answers.subscribe(() => {
      heard.push("second");
    });

    grant.with(EDITOR).folder.rename(FOLDER);
    expect(heard).toEqual(["first"]);
  });

  test("somebody who hears of ada starts bob, and only bob is there", async () => {
    const server = createMockAdapter<Rules>();
    const stopped: string[] = [];

    const grant = create({
      load: server.adapter.load,
      listen: ({ who }) => {
        stopped.push(`listens to ${who}`);

        return () => {
          stopped.push(`stops ${who}`);
        };
      },
    });

    const stop = grant.diagnostics.subscribe(() => {
      if (grant.diagnostics.get().who === "ada") {
        stop();
        grant.start({ who: "bob" }).catch(() => {});
      }
    });

    await grant.start({ who: "ada" });
    await vi.advanceTimersByTimeAsync(0);

    expect(server.asked).toEqual(["bob"]);
    expect(grant.diagnostics.get()).toMatchObject({ who: "bob" });
    grant.dispose();
    expect(stopped).toEqual(["listens to bob", "stops bob"]);
  });

  test("an adapter that says changed at once, to somebody who leaves then", async () => {
    const stopped: string[] = [];

    const grant = create({
      load,
      listen: ({ who, changed }) => {
        if (who === "ada") {
          changed();
        }

        return () => {
          stopped.push(who);
        };
      },
    });

    const stop = grant.status.subscribe(() => {
      stop();
      grant.start({ who: "bob" }).catch(() => {});
    });

    await grant.start({ who: "ada" });
    await vi.advanceTimersByTimeAsync(0);

    expect(stopped).toEqual(["ada"]);
    expect(grant.diagnostics.get().who).toBe("bob");
    grant.dispose();
    expect(stopped).toEqual(["ada", "bob"]);
  });

  // An app may do anything when a load is stopped, or when the adapter lets go of its line.
  const OTHERS: [string, (grant: Grant<Rules>) => Promise<void>, string[]][] = [
    ["starts carol", (grant) => grant.start({ who: "carol" }), ["carol"]],
    ["starts ada again", (grant) => grant.start({ who: "ada" }), ["ada"]],
    ["loads once more", (grant) => grant.refresh(), []],
  ];

  const LEAVING: [string, (grant: Grant<Rules>) => unknown, string | null][] = [
    ["bob comes", (grant) => grant.start({ who: "bob" }), "bob"],
    [
      "bob comes with what he had",
      (grant) =>
        grant.start({
          who: "bob",
          loaded: { who: { id: "bob" }, held: [], revision: 1 },
        }),
      "bob",
    ],
    ["a guest comes", (grant) => grant.start({ who: null }), null],
    ["nobody is there", (grant) => grant.dispose(), null],
  ];

  test.each(
    ["load", "line"].flatMap((stopped) =>
      OTHERS.flatMap(([what, react, [last]]) =>
        LEAVING.map(([when, leave, next]) => ({
          name: `${when}, and whoever hears that the ${stopped} of ada stopped ${what}`,
          stopped,
          react,
          leave,
          who: last ?? next,
        })),
      ),
    ),
  )("$name", async ({ stopped, react, leave, who: expected }) => {
    const answers: (() => void)[] = [];
    const running: Promise<void>[] = [];
    const open = new Set<string>();
    let isFirst = true;

    const hear = (what: string, name: string) => {
      open.delete(name);

      if (what === stopped && isFirst) {
        isFirst = false;
        running.push(react(grant));
      }
    };

    const grant = create({
      load: ({ who, signal }) =>
        new Promise((resolve) => {
          const name = `load ${answers.length} of ${who}`;

          open.add(name);
          signal.addEventListener("abort", () => hear("load", name));

          answers.push(() => {
            // Bob has nothing, so whatever he may do is from somebody else.
            const held: Loaded<Rules>["held"] =
              who === "bob" ? [] : [{ role: "editor", on: "everywhere" }];

            resolve({ revision: 1, who: { id: who }, held });
          });
        }),
      listen: ({ who }) => {
        const name = `line of ${who}`;

        open.add(name);

        return () => hear("line", name);
      },
    });

    running.push(grant.start({ who: "ada" }));
    leave(grant);

    const isNobody = grant.status.get().status === "idle";

    answers.forEach((answer) => {
      answer();
    });
    await Promise.all(running);

    // Whoever was started last is there, with their own rights.
    expect(grant.diagnostics.get().who).toBe(expected);
    expect(grant.rights.get().folder.rename.why(FOLDER).who).toBe(expected);

    if (expected === null) {
      expect(rename(grant)).toBe(isNobody ? "unknown" : "no");
    } else {
      expect(rename(grant)).toBe(expected === "bob" ? "no" : "yes");
    }

    // An adapter with one line for each person loses it when the old one is closed last.
    expect([...open].filter((name) => name.startsWith("line"))).toEqual(
      expected === null ? [] : [`line of ${expected}`],
    );

    grant.dispose();
    expect([...open]).toEqual([]);
    expect(rename(grant)).toBe("unknown");
  });

  test("somebody who hears that it loads, loads once more", async () => {
    const server = createMockAdapter<Rules>();
    const grant = create(server.adapter);

    const stop = grant.status.subscribe(() => {
      stop();
      grant.refresh().catch(() => {});
    });

    await grant.start({ who: "ada" });
    await vi.advanceTimersByTimeAsync(0);

    expect(server.asked).toEqual(["ada"]);
    expect(grant.status.get()).toEqual({ status: "ready" });
    grant.dispose();
  });

  test("somebody who hears of a role that ends starts bob, and it ends for nobody", async () => {
    const grant = create({
      load: async ({ who }) => ({
        revision: 1,
        who: { id: who },
        held:
          who === "ada"
            ? [{ role: "editor", on: "everywhere", until: 1_000 }]
            : [{ role: "editor", on: "everywhere" }],
      }),
    });

    const stop = grant.rights.subscribe(() => {
      if (rename(grant) === "yes") {
        stop();
        grant.start({ who: "bob" }).catch(() => {});
      }
    });

    await grant.start({ who: "ada" });
    await vi.advanceTimersByTimeAsync(2_000);

    expect(grant.diagnostics.get().who).toBe("bob");
    expect(rename(grant)).toBe("yes");
    expect(vi.getTimerCount()).toBe(0);
    grant.dispose();
  });

  test("somebody who hears that it loads and leaves loads nothing", async () => {
    const ask = vi.fn(load);
    const grant = create({ load: ask });

    grant.status.subscribe(() => {
      if (grant.status.get().status === "loading") {
        grant.dispose();
      }
    });

    await grant.start({ who: "ada" });

    expect(ask).not.toHaveBeenCalled();
    expect(rename(grant)).toBe("unknown");
  });

  test("a line that says changed while it is closed loads nothing for the next one", async () => {
    const ask = vi.fn(load);

    const grant = create({
      load: ask,
      listen:
        ({ changed }) =>
        () => {
          changed();
        },
    });

    await grant.start({ who: "ada" });
    ask.mockClear();

    const heard: string[] = [];

    grant.rights.subscribe(() => {
      heard.push(rename(grant));
    });

    await grant.start({
      who: "bob",
      loaded: { revision: 1, ...EDITOR, who: { id: "bob" } },
    });

    expect(heard).toEqual(["yes"]);
    expect(ask).toHaveBeenCalledTimes(1);
    grant.dispose();
  });

  test("a line that cannot begin takes nobody away who came meanwhile", async () => {
    const grant = create({
      load: async ({ who }) => ({ revision: 1, ...EDITOR, who: { id: who } }),
      listen: ({ who, changed }) => {
        if (who === "ada") {
          changed();

          throw new Error("no socket");
        }

        return () => {};
      },
    });

    const starts: Promise<void>[] = [];

    grant.status.subscribe(() => {
      if (starts.length === 0 && grant.status.get().status === "loading") {
        starts.push(grant.start({ who: "bob" }));
      }
    });

    await expect(grant.start({ who: "ada" })).rejects.toThrow("no socket");
    await Promise.all(starts);

    expect(grant.diagnostics.get().who).toBe("bob");
    expect(rename(grant)).toBe("yes");
    grant.dispose();
  });

  test("whoever is taken away by a listener before them hears nothing", async () => {
    const grant = create({ load });
    let heard = 0;

    grant.rights.subscribe(() => stop());

    const stop = grant.rights.subscribe(() => {
      heard += 1;
    });

    await grant.start({ who: null });

    expect(heard).toBe(0);
  });

  test("a server that says changed after nobody listens", async () => {
    const heard: (() => void)[] = [];
    const ask = vi.fn(load);

    const grant = create({
      load: ask,
      listen: ({ changed }) => {
        heard.push(changed);

        return () => {};
      },
    });

    await grant.start({ who: "ada" });
    grant.dispose();
    heard[0]?.();

    expect(ask).toHaveBeenCalledOnce();
  });

  test("a listener that breaks stops nobody else", async () => {
    const reported = vi.fn();
    const grant = create({ load });
    let heard = 0;

    process.once("uncaughtException", reported);
    grant.rights.subscribe(() => {
      throw new Error("a mistake in a screen");
    });
    grant.rights.subscribe(() => {
      heard += 1;
    });
    await grant.start({ who: null });
    await vi.advanceTimersByTimeAsync(0);

    expect(heard).toBe(1);
    expect(reported).toHaveBeenCalledOnce();
  });

  test("whoever wants to hear of mistakes does, also of slow ones, and the host is left alone", async () => {
    const reported = vi.fn();
    const onError = vi.fn();
    const mistake = new Error("a mistake in a screen");
    const slow = new Error("the list of refusals is away");
    const line = new Error("the line does not close");

    const grant = new Grant({
      resources,
      onError,
      adapter: {
        load,
        listen: () => () => {
          throw line;
        },
      },
    });

    process.once("uncaughtException", reported);
    grant.rights.subscribe(() => {
      throw mistake;
    });
    grant.answers.subscribe(() => Promise.reject(slow));
    await grant.start({ who: "ada" });

    expect(rename(grant)).toBe("yes");

    grant.dispose();
    await vi.advanceTimersByTimeAsync(0);
    process.off("uncaughtException", reported);

    expect(new Set(onError.mock.calls.flat())).toEqual(
      new Set([mistake, slow, line]),
    );
    expect(reported).not.toHaveBeenCalled();
  });

  test.each<[string, () => unknown]>([
    [
      "at once",
      () => {
        throw new Error("the report is away");
      },
    ],
    ["later", () => Promise.reject(new Error("the report is away"))],
  ])(
    "a mistake in what hears of mistakes goes to the host, %s",
    async (_, onError) => {
      const reported = vi.fn();
      const grant = new Grant({ resources, onError, adapter: { load } });

      process.once("uncaughtException", reported);
      grant.status.subscribe(() => {
        // Only once, because the test hears only one.
        if (grant.status.get().status === "ready") {
          throw new Error("a mistake in a screen");
        }
      });
      await grant.start({ who: null });
      await vi.advanceTimersByTimeAsync(0);

      expect(reported.mock.calls[0]?.[0]).toMatchObject({
        message: "the report is away",
      });
    },
  );
});

test("an adapter that cannot listen leaves nobody behind, so the next start is a fresh one", async () => {
  const listen = vi.fn<NonNullable<Adapter<Rules>["listen"]>>(() => () => {});

  listen.mockImplementationOnce(() => {
    throw new Error("no socket");
  });

  const grant = create({ load, listen });

  await expect(grant.start({ who: "ada" })).rejects.toThrow("no socket");
  expect(grant.status.get()).toEqual({ status: "idle" });
  expect(rename(grant)).toBe("unknown");

  await grant.start({ who: "ada" });

  expect(listen).toHaveBeenCalledTimes(2);
  expect(rename(grant)).toBe("yes");
  grant.dispose();
});

test("whoever leaves is let go of once, and no alarm clock stays behind", async () => {
  const stop = vi.fn();

  const grant = create({
    load: () => Promise.reject(new Error("down")),
    listen: () => stop,
  });

  await grant.start({ who: "ada" });
  expect(vi.getTimerCount()).toBe(1);

  grant.dispose();
  expect(vi.getTimerCount()).toBe(0);

  grant.dispose();
  await grant.start({ who: null });
  expect(stop).toHaveBeenCalledTimes(1);
});

test("the same person again only loads again", async () => {
  const server = createMockAdapter<Rules>();
  const grant = create(server.adapter);

  server.change(EDITOR);
  await grant.start({ who: "ada" });

  const rights = grant.rights.get();

  await grant.start({ who: "ada" });

  expect(grant.rights.get()).toBe(rights);
  expect(server.asked).toEqual(["ada", "ada"]);
  grant.dispose();
});

describe("rights that the app brings along", () => {
  const ADA = { revision: 3, ...EDITOR };

  test("are there at once, and heard once", async () => {
    const server = createMockAdapter<Rules>();
    const grant = create(server.adapter);
    const heard: string[] = [];

    server.pause();
    grant.rights.subscribe(() => heard.push(rename(grant)));

    const started = grant.start({ who: "ada", loaded: ADA });

    expect(heard).toEqual(["yes"]);
    expect(grant.status.get()).toEqual({ status: "loading" });
    expect(server.isListening()).toBe(true);

    server.resume();
    await started;
    grant.dispose();
  });

  test("need no adapter, and a newer answer comes in the same way", async () => {
    const grant = create();

    await grant.start({ who: "ada", loaded: ADA });

    expect(rename(grant)).toBe("yes");
    expect(grant.status.get()).toEqual({ status: "ready" });

    await grant.start({
      who: "ada",
      loaded: { ...ADA, revision: 2, held: [] },
    });

    expect(rename(grant)).toBe("yes");

    await grant.start({
      who: "ada",
      loaded: { ...ADA, revision: 4, held: [] },
    });

    expect(rename(grant)).toBe("no");
  });

  test("may also be those of a guest, who opened a link that somebody shared", async () => {
    const grant = create();

    await grant.start({ who: null });

    expect(rename(grant)).toBe("no");

    await grant.start({
      who: null,
      loaded: { revision: 1, who: null, held: EDITOR.held },
    });

    expect(rename(grant)).toBe("yes");
    expect(grant.status.get()).toEqual({ status: "ready" });

    await grant.start({ who: null });

    expect(rename(grant)).toBe("no");
  });

  test("of somebody else are refused, and then nobody is there", async () => {
    const grant = create();

    for (const who of ["bob", null]) {
      await grant.start({ who: "ada", loaded: ADA });
      await expect(grant.start({ who, loaded: ADA })).rejects.toThrow(
        "Grant: `loaded` is about somebody else than `who`.",
      );

      expect(rename(grant)).toBe("unknown");
      expect(grant.diagnostics.get().who).toBeNull();
    }
  });
});

test.each([
  ["without an id", create({ load }), { who: "" }],
  ["without anything to load from", create(), { who: "bob" }],
])(
  "a start %s is a mistake, and does not leave the one before on the screen",
  async (_, grant, wrong) => {
    await grant.start({ who: "ada", loaded: { revision: 1, ...EDITOR } });
    expect(rename(grant)).toBe("yes");

    await expect(grant.start(wrong)).rejects.toThrow(GrantError);

    expect(rename(grant)).toBe("unknown");
    expect(grant.diagnostics.get().who).toBeNull();
  },
);

test("nobody is loaded before start, and nobody without an adapter", async () => {
  const server = createMockAdapter<Rules>();
  const grant = create(server.adapter);

  await grant.refresh();
  await grant.start({ who: null });
  await grant.refresh();

  expect(server.asked).toEqual([]);

  const alone = create();

  await alone.start({ who: null });
  await alone.refresh();
  await alone.start({ who: "ada", loaded: { revision: 1, ...EDITOR } });
  await alone.refresh();

  expect(alone.status.get()).toEqual({ status: "ready" });
});

test("after a failure it asks again, slower each time, and at most every minute", async () => {
  const moments: number[] = [];

  const grant = create({
    load: () => {
      moments.push(Date.now());

      return Promise.reject(new Error("offline"));
    },
  });

  await grant.start({ who: "ada" });
  await vi.advanceTimersByTimeAsync(200_000);

  expect(moments).toEqual([
    0, 1_000, 3_000, 7_000, 15_000, 31_000, 63_000, 123_000, 183_000,
  ]);
  grant.dispose();
  await vi.advanceTimersByTimeAsync(200_000);
  expect(moments).toHaveLength(9);
});

test("diagnostics have ids and no content, and the same object while nothing changed", async () => {
  const seen: Diagnostics[] = [];

  const grant = create({
    load: () => Promise.reject(new Error("The office is closed.")),
  });

  grant.diagnostics.subscribe(() => seen.push(grant.diagnostics.get()));
  await grant.start({ who: "ada" });

  expect(grant.diagnostics.get()).toBe(grant.diagnostics.get());
  expect(seen.at(-1)).toEqual({
    who: "ada",
    revision: null,
    held: [],
    status: {
      status: "failed",
      message: "The office is closed.",
      failures: 1,
    },
  });
  grant.dispose();

  const failing: Adapter<Rules> = { load };

  // Who is not ours throws anything.
  for (const [error, message] of [
    ["offline", "offline"],
    [{ secret: "x" }, "object"],
  ]) {
    Reflect.set(failing, "load", () => Promise.reject(error));

    const other = create(failing);

    await other.start({ who: "ada" });
    expect(other.diagnostics.get().status).toHaveProperty("message", message);
    other.dispose();
  }
});

test("every answer is told, with ids and without content", () => {
  const heard: Answer[] = [];
  const grant = create();
  const rights = grant.with(EDITOR);
  const stop = grant.answers.subscribe((answer) => heard.push(answer));

  rights.folder.rename(FOLDER);
  Reflect.apply(rights.folder.rename, undefined, [{ id: 7 }]);
  rights.folder.rename.ever();
  grant.blank().folder.read(FOLDER);
  stop();
  rights.folder.read(FOLDER);

  expect(heard).toMatchSnapshot();
});
