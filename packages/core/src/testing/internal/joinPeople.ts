import { createPeople } from "src/testing/createPeople";
import type { AnyGrant } from "src/types/AnyGrant";
import type { AnyPeopleOption } from "src/types/AnyPeopleOption";
import type { TestPerson } from "src/types/TestPerson";

/** Everybody who may come for one of these objects, and nobody twice: several objects bring the same guest. */
export const joinPeople = (
  options: AnyPeopleOption & { grant: AnyGrant; type: string; rows: object[] },
): TestPerson[] => {
  const { rows, people, ...rest } = options;

  const everybody =
    people ?? rows.flatMap((row) => createPeople({ ...rest, row }));

  return [
    ...new Map(
      everybody.map((person) => [JSON.stringify(person.loaded), person]),
    ).values(),
  ];
};
