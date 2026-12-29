import type { createRandom } from "src/testing/internal/createRandom";
import type { StressStep } from "src/types/StressStep";
import type { TestPerson } from "src/types/TestPerson";

type Options = {
  random: ReturnType<typeof createRandom>;
  length: number;
  users: string[];
  people: TestPerson[];
  actions: string[];
  rows: object[];
};

/** Draws what happens. Some requests are still on their way when the roles change, and some come after it. */
export const createHistory = (options: Options): StressStep[] => {
  const { random, length, users, people, actions, rows } = options;

  /** One of them, and none when there is none. */
  const pick = <Item>(items: Item[]): Item[] => {
    const at = random(items.length);

    return items.slice(at, at + 1);
  };

  const draw = (): StressStep[] => {
    const kind = random(10);

    if (kind < 2) {
      return [{ does: "wait" }];
    }

    if (kind < 5) {
      return pick(users).flatMap((who) =>
        pick(people).map(({ name, loaded: { who: facts, held } }) => ({
          does: "become",
          who,
          person: { name, loaded: { who: { ...facts, id: who }, held } },
        })),
      );
    }

    return pick(users).flatMap((who) =>
      pick(actions).flatMap((action) =>
        pick(rows).map((row) => ({ does: "ask", who, action, row })),
      ),
    );
  };

  return Array.from({ length }, draw).flat();
};
