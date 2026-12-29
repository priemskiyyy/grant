import type { TestPerson } from "src/types/TestPerson";

/** Everybody with one role once more for each of these ends. Whoever has a role for a week gives it for a week at most. */
export const addEnds = (people: TestPerson[], ends: number[]): TestPerson[] =>
  people.flatMap((person) => {
    const { name, loaded } = person;
    const [held, ...others] = loaded.held;

    // The others are about several roles, or about one that has ended.
    if (held === undefined || held.until !== undefined || others.length > 0) {
      return [person];
    }

    return [
      person,
      ...ends.map((until) => ({
        name: `${name} until ${new Date(until).toISOString()}`,
        loaded: { ...loaded, held: [{ ...held, until }] },
      })),
    ];
  });
