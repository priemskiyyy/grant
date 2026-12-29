import { compareLocks, createLock } from "@priemskiyyy/grant/testing";
import type { LockChange, RightsLock } from "@priemskiyyy/grant/testing";
import type { Command } from "src/types/Command";
import { CommandError } from "src/utils/CommandError";
import { count } from "src/utils/count";
import { describeWays } from "src/utils/describeWays";
import { isRecord } from "src/utils/isRecord";
import { parseJson } from "src/utils/parseJson";

/** What is worst comes first. */
const ORDER: LockChange["change"][] = ["more", "other", "less"];

const isTexts = (value: unknown) =>
  Array.isArray(value) &&
  value.every((text: unknown) => typeof text === "string");

const isLock = (value: unknown): value is RightsLock =>
  isRecord(value) && Object.values(value).every(isTexts);

const readLock = (file: string, text: string) => {
  // Somebody may have merged it by hand.
  const lock = parseJson(text, isLock);

  if (lock === null) {
    throw new CommandError(
      `${file} is no lock. \`grant lock\` writes a new one.`,
    );
  }

  return lock;
};

const describeSide = (ways: string[] | null) => {
  if (ways === null) {
    return "not there";
  }

  return describeWays(ways);
};

const describeChange = ({ change, fact, before, after }: LockChange) =>
  `${change}: ${fact}: ${describeSide(before)} -> ${describeSide(after)}`;

const listChanges = (before: RightsLock, after: RightsLock) => {
  const changes = compareLocks(before, after);

  return ORDER.flatMap((one) =>
    changes.flatMap((change) => {
      if (change.change !== one) {
        return [];
      }

      return [describeChange(change)];
    }),
  );
};

export const lockRules: Command = {
  words: [],
  options: ["isCheck"],
  says: "writes down what every role may do. --check compares, for the CI",
  run: ({ options: { isCheck = false }, config, io }) => {
    const { grant, lock: file = "grant.lock.json" } = config;
    const lock = createLock(grant.resources);
    const facts = count(Object.keys(lock).length, "fact");

    if (isCheck) {
      const text = io.read(file);

      if (text === null) {
        throw new CommandError(
          `There is no ${file} yet. \`grant lock\` writes it.`,
        );
      }

      return {
        text: `Compared ${facts} with ${file}. When a change is right, \`grant lock\` writes it down, and a person reads it in the review.`,
        data: { file },
        problems: listChanges(readLock(file, text), lock),
      };
    }

    io.write(file, `${JSON.stringify(lock, null, 2)}\n`);

    return { text: `Wrote ${facts} to ${file}.`, data: { file, lock } };
  },
};
