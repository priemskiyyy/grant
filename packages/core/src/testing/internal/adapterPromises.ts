import { isSame } from "src/living/isSame";
import { readAnswer } from "src/living/readAnswer";
import type { AnyAdapterFixture } from "src/types/AnyAdapterFixture";
import type { Held } from "src/types/Held";

type Tools = {
  /** Waits until it is so, and says whether it came. */
  until: (isSo: () => boolean) => Promise<boolean>;
  load: () => Promise<ReturnType<typeof readAnswer>>;
};

type Promised = (fixture: AnyAdapterFixture, tools: Tools) => Promise<boolean>;

const NOTHING: Held[] = [];
const SOMETHING: Held[] = [{ role: "admin", on: { type: "team", id: "t1" } }];

/** A whole second, because many databases keep no more. */
const LATER = 4_000_000_000_000;

const ENDING: Held[] = [
  { role: "admin", on: { type: "team", id: "t1" }, until: LATER },
];

const SEVERAL: Held[] = [
  { role: "admin", on: { type: "team", id: "t1" } },
  { role: "admin", on: { type: "team", id: "t2" } },
  { role: "viewer", on: "everywhere" },
];

const CUSTOM: Held[] = [
  { role: { name: "Night shift", can: ["ticket.read"] }, on: "everywhere" },
];

/** Counts how often the adapter says that something changed. */
const hear = ({ adapter, who }: AnyAdapterFixture) => {
  const heard = { times: 0 };

  const stop = adapter.listen?.({
    who,
    changed: () => {
      heard.times += 1;
    },
  });

  return { heard, stop: stop ?? null };
};

/** What every adapter has to keep, and what is said when it does not. */
export const adapterPromises: { [problem: string]: Promised } = {
  "`load` answers for somebody else": async ({ who, id = who }, { load }) => {
    const { person } = await load();

    return person.who?.id === id;
  },

  "`load` does not say what the server knows": async ({ change }, { load }) => {
    for (const held of [SOMETHING, NOTHING, SOMETHING]) {
      await change(held);

      const { person } = await load();

      if (!isSame(person.held, held)) {
        return false;
      }
    }

    return true;
  },

  "`load` forgets when a role ends, so it never does": async (
    { change },
    { load },
  ) => {
    await change(ENDING);

    const { person } = await load();

    return isSame(
      person.held.map(({ until }) => until),
      ENDING.map(({ until }) => until),
    );
  },

  "`load` does not give all roles": async ({ change }, { load }) => {
    await change(SEVERAL);

    const { person } = await load();

    return (
      person.held.length === SEVERAL.length &&
      SEVERAL.every((one) => person.held.some((other) => isSame(one, other)))
    );
  },

  "`load` changes a role that somebody put together in the app": async (
    { change, custom = true },
    { load },
  ) => {
    if (!custom) {
      return true;
    }

    await change(CUSTOM);

    const { person } = await load();

    return isSame(person.held, CUSTOM);
  },

  "an answer after a change has no higher `revision`, so Grant takes it for an old one":
    async ({ change }, { load }) => {
      await change(SOMETHING);

      const before = await load();

      await change(NOTHING);

      const after = await load();

      return after.revision > before.revision;
    },

  "`load` gives an answer although the server cannot be reached, so an outage looks like a person without roles":
    async ({ adapter, who, fail }) => {
      await fail();

      return adapter.load({ who, signal: new AbortController().signal }).then(
        () => false,
        () => true,
      );
    },

  "`load` does not end after it was stopped": async (
    { adapter, who },
    { until },
  ) => {
    const stop = new AbortController();
    let isOver = false;

    const end = () => {
      isOver = true;
    };

    adapter.load({ who, signal: stop.signal }).then(end, end);
    stop.abort();

    return until(() => isOver);
  },

  "`listen` does not say that something changed": async (
    fixture,
    { until },
  ) => {
    const { heard, stop } = hear(fixture);

    if (stop === null) {
      return true;
    }

    await fixture.change(SOMETHING);

    const isHeard = await until(() => heard.times > 0);

    stop();

    return isHeard;
  },

  "`listen` goes on after it was stopped": async (fixture, { until }) => {
    const { heard, stop } = hear(fixture);

    if (stop === null) {
      return true;
    }

    stop();
    // React stops twice in development, and so does everybody else some day.
    stop();
    await fixture.change(SOMETHING);

    return !(await until(() => heard.times > 0));
  },

  "`listen` says nothing after a lost connection is back, so what changed meanwhile is never known":
    async (fixture, { until }) => {
      const { heard, stop } = hear(fixture);

      if (stop === null || fixture.reconnect === undefined) {
        return true;
      }

      // It may say so once when it begins.
      await until(() => heard.times > 0);

      const before = heard.times;

      await fixture.reconnect();

      const isHeard = await until(() => heard.times > before);

      stop();

      return isHeard;
    },
};
