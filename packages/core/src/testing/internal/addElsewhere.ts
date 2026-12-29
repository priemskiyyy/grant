import { ANOTHER } from "src/testing/internal/ANOTHER";
import { nameRole } from "src/testing/internal/nameRole";
import { isSame } from "src/living/isSame";
import type { Held } from "src/types/Held";
import type { TestPerson } from "src/types/TestPerson";

/** Everybody who may give something here, once more with all other roles in another place. For a server that asks here whether they may, and forgets the place when it asks what they have. */
export const addElsewhere = (
  people: TestPerson[],
  roles: Held["role"][],
  mayGive: (person: TestPerson) => boolean,
): TestPerson[] =>
  people.flatMap((person) => {
    const { name, loaded } = person;
    const [held, ...more] = loaded.held;

    if (
      held === undefined ||
      held.on === "everywhere" ||
      more.length > 0 ||
      !mayGive(person)
    ) {
      return [person];
    }

    const { type } = held.on;
    const others = roles.filter((role) => !isSame(role, held.role));

    if (others.length === 0) {
      return [person];
    }

    return [
      person,
      {
        name: `${name} and ${others.map(nameRole).join(" and ")} of another ${type}`,
        loaded: {
          ...loaded,
          // Those that are worth nothing come first, for a server that looks at the first one.
          held: [
            ...others.map((role) => ({ role, on: { type, id: ANOTHER } })),
            held,
          ],
        },
      },
    ];
  });
