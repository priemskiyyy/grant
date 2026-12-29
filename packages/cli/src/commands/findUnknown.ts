import type { Command } from "src/types/Command";
import { CommandError } from "src/utils/CommandError";
import { count } from "src/utils/count";

export const findUnknown: Command = {
  words: [],
  options: [],
  says: "roles and actions in your database that the code does not know any more",
  run: async ({ config: { grant, held } }) => {
    if (held === undefined) {
      throw new CommandError(
        "Your config has no `held`, which gives every role that is written down in your database.",
      );
    }

    const all = await held();

    // A query that finds nothing looks the same as a database without a mistake.
    if (all.length === 0) {
      throw new CommandError(
        "`held` of your config gave no role at all, so there was nothing to look at.",
      );
    }

    return {
      text: `Looked at ${count(all.length, "role")} that people hold.`,
      data: { looked: all.length },
      problems: grant
        .unknown(all)
        .map((name) => `${name} is not in the code, so it gives nothing`),
    };
  },
};
