import { isRef } from "src/rules/isRef";
import { readTerm } from "src/rules/readTerm";
import { refuse } from "src/rules/refuse";
import type { Conditions } from "src/types/Conditions";
import type { Term } from "src/types/Term";
import { isPlain } from "src/utils/isPlain";
import { isRecord } from "src/utils/isRecord";

const readTerms = (condition: unknown, at: string): Term[] => {
  if (isRef(condition)) {
    return [{ word: "is", given: condition }];
  }

  if (isPlain(condition)) {
    return [{ word: "is", given: [condition] }];
  }

  if (!isRecord(condition) || Object.keys(condition).length === 0) {
    return refuse(
      `${at} has nothing that can be compared. A condition is text, a number, true, false, null, \`me\`, \`my("...")\`, or an object such as { not: ... }.`,
    );
  }

  return Object.entries(condition).map(([word, given]) =>
    readTerm(word, given, at),
  );
};

/** Reads an object with conditions. `at` says where it stands. */
export const readConditions = (where: unknown, at: string): Conditions => {
  if (!isRecord(where)) {
    return refuse(
      `${at} has to be an object with conditions. A rule is data, so that the database can answer, too.`,
    );
  }

  return Object.entries(where).flatMap(([field, condition]) =>
    readTerms(condition, `"${field}" of ${at}`).map((term) => ({
      field,
      term,
    })),
  );
};
