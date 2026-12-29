import { Grant } from "@priemskiyyy/grant";
import type { Listen, Rights } from "@priemskiyyy/grant";
import { createPeople, testAdapter } from "@priemskiyyy/grant/testing";
import { HttpError } from "src/errors/HttpError";
import { http } from "src/http";
import { every } from "src/signals/every";
import { createServer } from "src/stories/createServer.fixture";
import { resources, tickets } from "src/stories/desk.fixture";
import type { HttpOptions } from "src/types/HttpOptions";
import { describe, expect, onTestFinished, test, vi } from "vitest";

const start = async (options: Partial<HttpOptions> = {}) => {
  const server = await createServer();

  onTestFinished(server.close);

  const adapter = http({ url: server.url, ...options });

  return { ...server, adapter };
};

const ask = (signal = new AbortController().signal) => ({ who: "ada", signal });

/** What `load` fails with. */
const refuse = async (options?: Partial<HttpOptions>, how?: () => void) => {
  const { adapter, breakDown } = await start(options);

  breakDown((response) => {
    how?.();
    response.writeHead(401).end();
  });

  return adapter.load(ask()).catch((error: unknown) => error);
};

test("it keeps every promise of an adapter", async () => {
  const problems = await testAdapter(async () => {
    const { adapter, change, close } = await start({ listen: [every(10)] });

    return {
      adapter,
      who: "ada",
      change: (held) => change({ held }),
      fail: close,
      reconnect: () => {},
    };
  });

  expect(problems).toEqual([]);
});

/** Everything that somebody can ask, answered. */
const answer = ({ ticket }: Rights<typeof resources>) =>
  tickets.map((one) => ({
    read: ticket.read(one),
    reply: ticket.reply(one),
    close: ticket.close(one),
    pick: ticket.pick(one),
  }));

test("whoever comes over the network may do the same as on the server", async () => {
  const { adapter, change } = await start();
  const [row = { id: "", team: "", assignee: null }] = tickets;
  const server = new Grant({ resources });

  const people = createPeople({
    grant: server,
    type: "ticket",
    row,
    who: { id: "ada", teams: ["t1"] },
  }).filter(({ loaded }) => loaded.who !== null);

  expect(people.length).toBeGreaterThan(5);

  for (const { loaded } of people) {
    const phone = new Grant({ resources, adapter });

    change(loaded);
    await phone.start({ who: "ada" });

    expect(answer(phone.rights.get())).toEqual(answer(server.with(loaded)));

    phone.dispose();
  }
});

describe("what is asked", () => {
  test("goes to one place, or to one for each person, with a fresh token", async () => {
    let token = 0;

    const { adapter, asked, url } = await start({
      headers: async () => {
        token += 1;

        return { authorization: `Bearer ${token}` };
      },
    });

    await adapter.load(ask());
    await adapter.load(ask());

    expect(asked).toMatchObject([
      { url: "/rights", headers: { authorization: "Bearer 1" } },
      {
        url: "/rights",
        headers: { authorization: "Bearer 2", accept: "application/json" },
      },
    ]);

    await http({ url: (who) => `${url}/${who}` }).load(ask());

    expect(asked.at(-1)).toMatchObject({ url: "/rights/ada" });
  });

  test("is never answered by a cache", async () => {
    const seen: (string | undefined)[] = [];

    const { adapter } = await start({
      fetch: (url, init) => {
        seen.push(init.cache);

        return fetch(url, init);
      },
    });

    await adapter.load(ask());

    expect(seen).toEqual(["no-store"]);
  });
});

describe("a failure", () => {
  test("says what the server answered with, so an app can ask to sign in again", async () => {
    const error = await refuse();

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({
      name: "HttpError",
      status: 401,
      message: "The server answered with 401.",
    });
  });

  test("is also a page where rights should be", async () => {
    const { adapter, breakDown } = await start();

    breakDown((response) => {
      response.end("<h1>Sign in</h1>");
    });

    await expect(adapter.load(ask())).rejects.toThrow(
      "The server answered with something that is no JSON. Is it the page where people sign in?",
    );
  });

  test("is also a network that is gone in the middle of the answer, and that is no wrong page", async () => {
    const lost = new TypeError("network error");

    const { load } = http({
      url: "/",
      fetch: async () =>
        new Response(
          new ReadableStream({
            start: (line) => {
              line.enqueue(new TextEncoder().encode('{"revision":'));
              line.error(lost);
            },
          }),
        ),
    });

    await expect(load(ask())).rejects.toBe(lost);
  });

  test("is also a server that says nothing, and one that stops in the middle", async () => {
    const { adapter, breakDown } = await start({ timeout: 50 });

    for (const how of ["", '{"revision":1,']) {
      breakDown((response) => {
        response.write(how);
      });

      await expect(adapter.load(ask())).rejects.toThrow(
        "The server said nothing for 50 ms.",
      );
    }
  });

  test("is also a token that never comes", async () => {
    const { adapter, asked } = await start({
      timeout: 50,
      headers: () => new Promise(() => {}),
    });

    await expect(adapter.load(ask())).rejects.toMatchObject({ status: null });
    expect(asked).toEqual([]);
  });

  test("leaves no timer behind", async () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });

    const load = (work: () => Promise<Response>) =>
      http({ url: "/", fetch: work }).load(ask());

    await expect(load(async () => Response.json({}))).resolves.toEqual({});
    await expect(
      load(async () => {
        throw new Error("no network");
      }),
    ).rejects.toThrow("no network");

    expect(vi.getTimerCount()).toBe(0);
  });
});

test("whoever leaves waits for nothing, and nothing goes on for them", async () => {
  const signals: (AbortSignal | null | undefined)[] = [];

  const { adapter } = await start({
    fetch: (_, { signal }) => {
      signals.push(signal);

      return new Promise(() => {});
    },
  });

  const stop = new AbortController();
  const waiting = adapter.load(ask(stop.signal));

  await expect.poll(() => signals).toHaveLength(1);
  stop.abort();

  await expect(waiting).rejects.toThrow("Nobody waits for it any more.");
  expect(signals.map((signal) => signal?.aborted)).toEqual([true]);
  await expect(adapter.load(ask(stop.signal))).rejects.toThrow("Nobody waits");
  expect(signals).toHaveLength(1);
});

describe("what says that something changed", () => {
  const create =
    (log: string[], name: string): Listen =>
    () => {
      log.push(`${name} begins`);

      return () => log.push(`${name} stops`);
    };

  test("is all of them, and all of them stop once", () => {
    const log: string[] = [];

    const { listen } = http({
      url: "/",
      listen: [create(log, "one"), create(log, "two")],
    });

    const stop = listen?.({ who: "ada", changed: () => {} });

    stop?.();
    stop?.();

    expect(log).toEqual(["one begins", "two begins", "one stops", "two stops"]);
  });

  test("loads at once, and once more for a hundred things that happen together", () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });

    let hear = () => {};

    const { listen } = http({
      url: "/",
      listen: [
        ({ changed }) => {
          hear = changed;

          return () => {};
        },
      ],
    });

    const changed = vi.fn();
    const stop = listen?.({ who: "ada", changed });

    // Somebody shares a hundred folders with Ada.
    for (let index = 0; index < 100; index += 1) {
      hear();
    }

    expect(changed).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(100);

    expect(changed).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(1_000);

    expect(changed).toHaveBeenCalledTimes(2);

    hear();
    hear();

    expect(changed).toHaveBeenCalledTimes(3);

    stop?.();
    vi.advanceTimersByTime(1_000);

    expect(changed).toHaveBeenCalledTimes(3);
  });

  test("leaves no timer behind when a signal speaks while it is stopped", () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });

    const { listen } = http({
      url: "/",
      listen: [
        ({ changed }) =>
          () => {
            changed();
          },
      ],
    });

    listen?.({ who: "ada", changed: () => {} })();

    expect(vi.getTimerCount()).toBe(0);
  });

  test("leaves none running when one cannot stop, and says so", () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });

    const log: string[] = [];

    let hear = () => {};

    const { listen } = http({
      url: "/",
      listen: [
        ({ changed }) => {
          hear = changed;

          return () => {
            throw new Error("already closed");
          };
        },
        create(log, "two"),
      ],
    });

    const changed = vi.fn();
    const stop = listen?.({ who: "ada", changed });

    hear();
    hear();
    expect(() => stop?.()).toThrow("already closed");
    vi.advanceTimersByTime(1_000);

    expect(log).toEqual(["two begins", "two stops"]);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  test("leaves none behind when one cannot begin", () => {
    const log: string[] = [];

    const { listen } = http({
      url: "/",
      listen: [
        create(log, "one"),
        () => {
          throw new Error("no socket");
        },
      ],
    });

    expect(() => listen?.({ who: "ada", changed: () => {} })).toThrow(
      "no socket",
    );
    expect(log).toEqual(["one begins", "one stops"]);
  });
});
