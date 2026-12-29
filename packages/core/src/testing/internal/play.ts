import { ask as askRules } from "src/testing/internal/ask";
import { getId } from "src/testing/internal/getId";
import type { AnyGrant } from "src/types/AnyGrant";
import type { StressStep } from "src/types/StressStep";
import type { TestPerson } from "src/types/TestPerson";

type Options = {
  grant: AnyGrant;
  type: string;
  steps: StressStep[];
  users: string[];
  become: (change: { who: string; person: TestPerson }) => void | Promise<void>;
  ask: (attempt: {
    who: string;
    action: string;
    row: object;
  }) => boolean | Promise<boolean>;
};

/** The server may have known this from `from` on, and not any more after `to`. */
type Version = { who: string; person: TestPerson; from: number; to: number };

/**
 * Plays one history, and says what went wrong first.
 *
 * While the roles change, both answers are fine. A request that begins after the change is over has to get the new one.
 */
export const play = async (options: Options): Promise<string | null> => {
  const { grant, type, steps, users, become, ask } = options;

  const versions: Version[] = [];
  const running = new Set<Promise<unknown>>();
  const failures: unknown[] = [];
  const checks: (() => string | null)[] = [];
  // A clock of its own: one tick for everything that begins or ends.
  let now = 0;

  const tick = () => {
    now += 1;

    return now;
  };

  const change = async (who: string, person: TestPerson) => {
    const before = versions.filter(
      (one) => one.who === who && one.to === Infinity,
    );

    versions.push({ who, person, from: tick(), to: Infinity });
    await become({ who, person });

    for (const version of before) {
      version.to = tick();
    }
  };

  const send = async (who: string, action: string, row: object) => {
    const from = tick();
    const did = await ask({ who, action, row });
    const to = tick();

    checks.push(() => {
      const known = versions.flatMap((version) => {
        if (version.who !== who || version.from > to || version.to < from) {
          return [];
        }

        return [version.person];
      });

      const isFine = known.some(
        (person) =>
          askRules(grant, person, { name: `${type}.${action}`, row }) === did,
      );

      if (isFine) {
        return null;
      }

      return `${who} ${did ? "could" : "could not"} ${action} ${getId(row)} as ${known.map(({ name }) => name).join(" or ")}`;
    });
  };

  const run = (work: Promise<void>) => {
    const done = work
      .catch((error: unknown) => failures.push(error))
      .finally(() => running.delete(done));

    running.add(done);
  };

  /** Waits until nothing runs. Whatever your server threw is thrown here. */
  const settle = async () => {
    await Promise.all(running);

    for (const error of failures) {
      throw error;
    }
  };

  for (const who of users) {
    await change(who, {
      name: "somebody without a role",
      loaded: { who: { id: who }, held: [] },
    });
  }

  // Two changes for one person at once have no order, so one waits for the other.
  const last = new Map<string, Promise<void>>();

  for (const step of steps) {
    if (step.does === "wait") {
      await settle();
    } else if (step.does === "ask") {
      run(send(step.who, step.action, step.row));
    } else {
      await last.get(step.who);

      const work = change(step.who, step.person);

      last.set(step.who, work);
      run(work);
    }
  }

  await settle();

  for (const check of checks) {
    const problem = check();

    if (problem !== null) {
      return problem;
    }
  }

  return null;
};
