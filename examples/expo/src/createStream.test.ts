import { createStream } from "src/createStream";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

type Line = ReadableStreamDefaultController<Uint8Array>;

/** A server that keeps the line open until the test says something. */
const createServer = () => {
  const lines: Line[] = [];
  const asked: { url: string; signal: AbortSignal }[] = [];

  const fetch = vi.fn(async (url: string, init: { signal: AbortSignal }) => {
    asked.push({ url, signal: init.signal });

    return {
      body: new ReadableStream<Uint8Array>({
        start: (line) => {
          lines.push(line);
        },
      }),
    };
  });

  return { lines, asked, fetch };
};

const start = (fetch: ReturnType<typeof createServer>["fetch"]) => {
  const changed = vi.fn();

  const stop = createStream({
    url: "/events",
    headers: () => ({ "x-person": "cleo" }),
    fetch,
    wait: 1000,
  })({ who: "cleo", changed });

  return { changed, stop };
};

const DATA = new TextEncoder().encode("data: changed\n\n");

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("it says so when it is connected, and for everything that comes", async () => {
  const server = createServer();
  const { changed, stop } = start(server.fetch);

  await vi.advanceTimersByTimeAsync(0);
  expect(changed).toHaveBeenCalledTimes(1);

  server.lines[0]?.enqueue(DATA);
  await vi.advanceTimersByTimeAsync(0);
  expect(changed).toHaveBeenCalledTimes(2);

  stop();
});

test("it comes back after the connection is lost, and says that something may have changed", async () => {
  const server = createServer();
  const { changed, stop } = start(server.fetch);

  await vi.advanceTimersByTimeAsync(0);
  server.lines[0]?.error(new Error("The train is in a tunnel"));
  await vi.advanceTimersByTimeAsync(999);
  expect(server.asked).toHaveLength(1);

  await vi.advanceTimersByTimeAsync(1);
  expect(server.asked).toHaveLength(2);
  expect(changed).toHaveBeenCalledTimes(2);

  stop();
});

test("it tries again when nobody answers", async () => {
  const server = createServer();

  server.fetch.mockRejectedValueOnce(new Error("Offline"));

  const { changed, stop } = start(server.fetch);

  await vi.advanceTimersByTimeAsync(500);
  expect(changed).not.toHaveBeenCalled();

  await vi.advanceTimersByTimeAsync(500);
  expect(changed).toHaveBeenCalledTimes(1);

  stop();
});

test("after stop it ends the connection and does not come back", async () => {
  const server = createServer();
  const { stop } = start(server.fetch);

  await vi.advanceTimersByTimeAsync(0);
  stop();
  expect(server.asked[0]?.signal.aborted).toBe(true);

  server.lines[0]?.close();
  await vi.advanceTimersByTimeAsync(10_000);
  expect(server.asked).toHaveLength(1);
});

test("it does not come back when it is stopped while it waits", async () => {
  const server = createServer();
  const { stop } = start(server.fetch);

  await vi.advanceTimersByTimeAsync(0);
  server.lines[0]?.close();
  await vi.advanceTimersByTimeAsync(500);
  stop();

  await vi.advanceTimersByTimeAsync(10_000);
  expect(server.asked).toHaveLength(1);
});
