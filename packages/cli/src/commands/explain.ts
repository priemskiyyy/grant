import { describeWhy, question } from "@priemskiyyy/grant";
import type { Command } from "src/types/Command";
import type { GrantConfig } from "src/types/GrantConfig";
import { CommandError } from "src/utils/CommandError";
import { isRecord } from "src/utils/isRecord";
import { parseJson } from "src/utils/parseJson";

const readRow = (text: string) => {
  const row = parseJson(text, isRecord);

  if (row === null) {
    throw new CommandError(
      `--row is an object as JSON, such as '{"team":"t1"}', and not ${text}.`,
    );
  }

  return row;
};

const findRow = async (
  { find = {} }: GrantConfig,
  {
    type,
    id,
    row,
  }: { type: string; id: string | undefined; row: string | undefined },
) => {
  if (row !== undefined && id !== undefined) {
    throw new CommandError(`Either ${id} or --row, and not both.`);
  }

  if (row !== undefined) {
    return readRow(row);
  }

  if (id === undefined) {
    throw new CommandError(
      `Which ${type}? Give its id, or --row for one that is not there yet.`,
    );
  }

  const look = find[type];

  if (look === undefined) {
    throw new CommandError(
      `Your config has no \`find.${type}\`, so nobody can look for ${id}. --row takes an object as JSON.`,
    );
  }

  const found = await look(id);

  if (found === null || found === undefined) {
    throw new CommandError(`There is no ${type} ${id}.`);
  }

  return { ...found };
};

/** What was typed after the person: a guest has no id, so everything stands one place earlier. */
const readWords = (words: string[], isGuest: boolean) => {
  if (isGuest) {
    const [name, id, spare] = words;

    if (spare !== undefined) {
      throw new CommandError(
        `"${spare}" is one word too many for a guest, who has no id.`,
      );
    }

    return { who: null, name, id };
  }

  const [who, name, id] = words;

  if (who === undefined) {
    throw new CommandError("Who? Give an id, or --guest for nobody.");
  }

  return { who, name, id };
};

export const explain: Command = {
  words: ["person", "type.action", "id?"],
  options: ["isGuest", "row"],
  says: "every step of an answer, for a person and an object",
  run: async ({ words, options: { isGuest = false, row }, config }) => {
    const { grant } = config;
    const { who, name = "", id } = readWords(words, isGuest);

    const outcome = await grant.for(who);

    if (outcome.status === "unavailable") {
      throw new Error(`The rights of ${who} could not be loaded.`, {
        cause: outcome.error,
      });
    }

    const ask = question(outcome.rights, name);

    if (ask === null) {
      throw new CommandError(
        `There is no action "${name}". \`grant list\` shows them all.`,
      );
    }

    const [type = ""] = name.split(".");

    const why = ask.why(await findRow(config, { type, id, row }));

    return { text: describeWhy(why).join("\n"), data: why };
  },
};
