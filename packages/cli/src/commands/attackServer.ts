import type { Command } from "src/types/Command";
import { count } from "src/utils/count";
import { listAttacks } from "src/utils/listAttacks";
import { runAll } from "src/utils/runAll";

export const attackServer: Command = {
  words: ["type?"],
  options: [],
  says: "sends everybody to your server, and compares what it did with the rules",
  run: async ({ words: [type], config }) => {
    let requests = 0;

    const attacks = listAttacks(config, {
      type,
      sent: () => {
        requests += 1;
      },
    });

    const problems = await runAll(
      attacks.map(
        ({ run }) =>
          () =>
            run(config.grant),
      ),
    );

    return {
      text: `Sent ${count(requests, "request")}.`,
      data: { requests },
      problems,
    };
  },
};
