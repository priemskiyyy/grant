import { createLock } from "@priemskiyyy/grant/testing";
import type { Command } from "src/types/Command";
import { CommandError } from "src/utils/CommandError";
import { describeWays } from "src/utils/describeWays";
import { formatTable } from "src/utils/formatTable";

export const listRules: Command = {
  words: ["type?"],
  options: [],
  says: "what every role may do, and when",
  run: ({ words: [type], config: { grant } }) => {
    const types = Object.keys(grant.resources);

    if (type !== undefined && !types.includes(type)) {
      throw new CommandError(
        `There is no resource "${type}". There is ${types.join(", ")}.`,
      );
    }

    const lists = Object.entries(grant.resources).flatMap(([one, resource]) => {
      if (type !== undefined && type !== one) {
        return [];
      }

      return [createLock({ [one]: resource })];
    });

    const text = lists
      .map((facts) =>
        formatTable(
          Object.entries(facts).map(([fact, ways]) => [
            fact,
            describeWays(ways),
          ]),
        ),
      )
      .join("\n\n");

    return { text, data: Object.fromEntries(lists.flatMap(Object.entries)) };
  },
};
