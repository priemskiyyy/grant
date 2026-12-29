import { Grant } from "src/Grant";
import { createIsolate } from "src/living/createIsolate";
import { createNews } from "src/living/createNews";
import { resource } from "src/rules/resource";
import type { Adapter } from "src/types/Adapter";
import type { AdapterAnswer } from "src/types/AdapterAnswer";

const folder = resource<{ id: string }>()({
  can: ["read", "rename"],
  roles: { editor: "everything", viewer: ["read"], anyone: { read: "always" } },
});

export const resources = { folder };

type Answer = AdapterAnswer<typeof resources>;

export type Role = "editor" | "viewer" | null;

/** What the server knows about one person, and when it learned it. */
export type Truth = { revision: number; role: Role; until?: number };

export type Load = {
  who: string;
  signal: AbortSignal;
  /** What the server knew when it was asked, which is what it answers. */
  truth: Truth;
  answer: () => void;
  spoil: () => void;
  fail: () => void;
};

export const FOLDER = { id: "f" };

const write = (who: string, { revision, role, until }: Truth): Answer => {
  if (role === null) {
    return { revision, who: { id: who }, held: [] };
  }

  return {
    revision,
    who: { id: who },
    held: [
      {
        role,
        on: { type: "folder", id: FOLDER.id },
        ...(until !== undefined && { until }),
      },
    ],
  };
};

const FIRST: Truth = { revision: 1, role: "editor" };

/** A server where every load waits until the test answers it, in any order. */
export const createOffice = (now: () => number) => {
  const truths = new Map<string, Truth>();
  const listeners = new Map<string, () => void>();
  const loads: Load[] = [];
  const stops = createNews<"load" | "line">(createIsolate());

  const read = (who: string): Truth => truths.get(who) ?? FIRST;

  const adapter: Adapter<typeof resources> = {
    load: ({ who, signal }) =>
      new Promise<Answer>((resolve, reject) => {
        const truth = read(who);

        const close = (finish: () => void) => () => {
          loads.splice(loads.indexOf(load), 1);
          finish();
        };

        const load: Load = {
          who,
          signal,
          truth,
          answer: close(() => resolve(write(who, truth))),
          spoil: close(() => {
            // What a server sends that nobody checked.
            const spoiled = write(who, truth);

            Reflect.set(spoiled, "held", {});
            resolve(spoiled);
          }),
          fail: close(() => reject(new Error("The office is closed."))),
        };

        loads.push(load);
        signal.addEventListener("abort", () => stops.tell("load"));
      }),

    listen: ({ who, changed }) => {
      listeners.set(who, changed);

      return () => {
        listeners.delete(who);
        stops.tell("line");
      };
    },
  };

  return {
    grant: new Grant({ resources, adapter, now }),
    loads,
    listeners,

    /** Tells when a load is stopped, and when nobody listens any more. */
    stopped: { subscribe: stops.subscribe },

    /** What an app knows before it asked: from its page, or from yesterday. */
    remember: (who: string, when: "old" | "new") =>
      write(who, when === "old" ? FIRST : read(who)),

    /** Somebody gives or takes a role. Without a word, or everybody hears of it. */
    change: (
      who: string,
      { role, until, isHeard }: Omit<Truth, "revision"> & { isHeard: boolean },
    ) => {
      truths.set(who, {
        revision: read(who).revision + 1,
        role,
        ...(until !== undefined && { until }),
      });

      if (isHeard) {
        listeners.get(who)?.();
      }
    },
  };
};
