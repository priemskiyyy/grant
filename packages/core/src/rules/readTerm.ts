import { isRef } from "src/rules/isRef";
import { refuse } from "src/rules/refuse";
import type { Plain } from "src/types/Plain";
import type { Term } from "src/types/Term";
import { isNumber } from "src/utils/isNumber";
import { isPlain } from "src/utils/isPlain";

const isList = (value: unknown): value is Plain[] =>
  Array.isArray(value) && value.every(isPlain);

const refuseWord = (word: string, at: string): never => {
  if (word === "has" || word === "in" || word === "not") {
    return refuse(
      `${at} gives \`${word}\` something that cannot be compared. A rule compares only text, numbers, true, false and null.`,
    );
  }

  if (word === "my") {
    return refuse(
      `${at} has a word beside \`my\`. A fact stands alone, or behind one word, such as { not: my("teams") }.`,
    );
  }

  return refuse(
    `${at} has the word "${word}", and a condition knows only \`not\`, \`in\`, \`lte\`, \`gte\` and \`has\`.`,
  );
};

/** Reads one word of a condition. `at` says where it stands. */
export const readTerm = (word: string, given: unknown, at: string): Term => {
  if (word === "lte" || word === "gte") {
    if (isRef(given)) {
      return { word, given };
    }

    if (isNumber(given)) {
      return { word, given: [given] };
    }

    return refuse(
      `${at} compares with \`${word}\`, and only a number has a size. A database sorts text in its own way.`,
    );
  }

  if (word === "has") {
    if (isRef(given)) {
      return { word, given };
    }

    if (isPlain(given)) {
      return { word, given: [given] };
    }
  }

  if (word === "in" && (isRef(given) || isList(given))) {
    return { word: "is", given: isRef(given) ? given : [...given] };
  }

  if (word === "not") {
    if (isRef(given)) {
      return { word, given };
    }

    if (isList(given)) {
      return { word, given: [...given] };
    }

    if (isPlain(given)) {
      return { word, given: [given] };
    }
  }

  return refuseWord(word, at);
};
