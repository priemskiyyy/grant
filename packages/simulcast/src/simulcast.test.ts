import { Grant, resource } from "@priemskiyyy/grant";
import type { AdapterAnswer, Held } from "@priemskiyyy/grant";
import { testAdapter } from "@priemskiyyy/grant/testing";
import { RealtimeClient } from "@priemskiyyy/simulcast";
import { websocket } from "@priemskiyyy/simulcast-websocket";
import { createMockAdapter } from "@priemskiyyy/simulcast/mock";
import { simulcast } from "src/simulcast";
import { createSocketServer } from "src/stories/createSocketServer.fixture";
import { expect, onTestFinished, test, vi } from "vitest";

const folder = resource<{ id: string }>()({
  can: ["read", "rename"],
  roles: { viewer: ["read"], editor: "everything" },
});

const resources = { folder };

type Answer = AdapterAnswer<typeof resources>;

const EDITOR: Held = { role: "editor", on: { type: "folder", id: "f1" } };

const isMessage = (
  value: unknown,
): value is { channel: string; data: unknown } =>
  typeof value === "object" &&
  value !== null &&
  "channel" in value &&
  typeof value.channel === "string";

/** A browser with a real WebSocket, and a server that knows the roles of Ada. */
const createRealtime = async () => {
  const server = await createSocketServer();

  const realtime = new RealtimeClient({
    adapter: websocket({
      url: server.url,
      reconnectDelay: 5,
      protocol: {
        subscribe: () => null,
        unsubscribe: () => null,
        decode: (event) => {
          const message: unknown = JSON.parse(`${event.data}`);

          if (!isMessage(message)) {
            throw new Error("This server says other things.");
          }

          return message;
        },
      },
    }),
  });

  const disconnect = realtime.connect();

  onTestFinished(async () => {
    disconnect();
    await server.close();
  });

  let answer: Answer = { revision: 1, who: { id: "ada" }, held: [EDITOR] };
  let isDown = false;

  return {
    ...server,
    disconnect,
    /** Without a word to anybody. */
    write: (held: Held[]) => {
      answer = { ...answer, revision: answer.revision + 1, held };
    },
    say: () => server.say({ channel: "rights:ada", data: "changed" }),
    breakDown: () => {
      isDown = true;
    },
    adapter: {
      load: async () => {
        if (isDown) {
          throw new Error("The server is gone.");
        }

        return answer;
      },
      listen: simulcast(realtime, { channel: (who) => `rights:${who}` }),
    },
  };
};

test("a role that goes away takes the button with it, and also one that went away in a tunnel", async () => {
  const { adapter, write, say, drop, isConnected } = await createRealtime();
  const grant = new Grant({ resources, adapter });

  onTestFinished(() => grant.dispose());

  const read = () => grant.rights.get().folder.rename({ id: "f1" }).status;

  await grant.start({ who: "ada" });
  await expect.poll(isConnected).toBe(true);

  expect(read()).toBe("yes");

  write([]);
  say();

  await expect.poll(read).toBe("no");

  write([EDITOR]);
  say();

  await expect.poll(read).toBe("yes");

  // Nobody says anything about it, because nobody is there to hear it.
  drop();
  write([]);

  await expect.poll(read).toBe("no");
});

test("an adapter that listens with it keeps every promise", async () => {
  const problems = await testAdapter(async () => {
    const { adapter, write, say, breakDown, drop, isConnected } =
      await createRealtime();

    return {
      adapter,
      who: "ada",
      change: async (held) => {
        write(held);
        await expect.poll(isConnected).toBe(true);
        say();
      },
      fail: breakDown,
      reconnect: drop,
    };
  });

  expect(problems).toEqual([]);
});

/** A provider that does what the test says. */
const createProvider = () => {
  const { adapter, connections } = createMockAdapter();
  const realtime = new RealtimeClient({ adapter });

  realtime.connect();

  const read = () => {
    const subscription = connections[0]?.subscriptions[0];

    if (subscription === undefined) {
      throw new Error("Nobody subscribed.");
    }

    return subscription;
  };

  return { realtime, read };
};

test("what was said meanwhile and comes again is heard as a message, and not as a gap", () => {
  const { realtime, read } = createProvider();
  const changed = vi.fn();

  const stop = simulcast(realtime, { channel: (who) => `rights:${who}` })({
    who: "ada",
    changed,
  });

  const { channel, observer } = read();

  expect(channel).toBe("rights:ada");

  observer.state("subscribed");

  expect(changed).toHaveBeenCalledTimes(1);

  observer.state("subscribing");
  observer.state("subscribed", { recovered: true });

  expect(changed).toHaveBeenCalledTimes(1);

  observer.state("subscribing");
  observer.state("subscribed", { recovered: false });

  expect(changed).toHaveBeenCalledTimes(2);

  stop();

  expect(read().disposeCount).toBe(1);
});

test("a channel that says other things as well is only heard when it is about rights", () => {
  const { realtime, read } = createProvider();
  const changed = vi.fn();

  onTestFinished(
    simulcast(realtime, {
      channel: (who) => `people:${who}`,
      only: ({ event }) => event === "rights",
    })({ who: "ada", changed }),
  );

  read().observer.publication({ event: "typing", data: null, native: null });

  expect(changed).not.toHaveBeenCalled();

  read().observer.publication({ event: "rights", data: null, native: null });

  expect(changed).toHaveBeenCalledTimes(1);
});
