import { stress } from "@priemskiyyy/grant/testing";
import type { Command } from "src/types/Command";
import { listAsked } from "src/utils/listAsked";
import { refuseEmpty } from "src/utils/refuseEmpty";
import { runAll } from "src/utils/runAll";

export const stressServer: Command = {
  words: ["type?"],
  options: ["runs", "seed"],
  says: "takes roles away while requests run, and looks for an answer that was never right",
  run: async ({ words: [type], options: { runs, seed }, config }) => {
    const { grant } = config;
    const asked = listAsked(config.stress, type);

    refuseEmpty(asked, { name: "stress", type });

    const problems = await runAll(
      asked.map(({ type: one, options }) => async () => {
        const story = await stress({
          ...options,
          grant,
          type: one,
          ...(runs !== undefined && { runs }),
          ...(seed !== undefined && { seed }),
        });

        if (story.length === 0) {
          return [];
        }

        // The mistake and its history belong together.
        return [story.join("\n")];
      }),
    );

    const types = asked.map(({ type: one }) => one);

    return {
      text: `Changed the roles of people while they asked for ${types.join(", ")}.`,
      data: { types },
      problems,
    };
  },
};
