import { plant } from "@priemskiyyy/grant/testing";
import type { Command } from "src/types/Command";
import { listAttacks } from "src/utils/listAttacks";
import { runAll } from "src/utils/runAll";

export const plantMistakes: Command = {
  words: ["type?"],
  options: [],
  says: "puts mistakes into the rules, and tells which of them the attack does not notice",
  run: async ({ words: [type], config }) => {
    const { grant, except = {} } = config;
    const attacks = listAttacks(config, { type });
    const types = [...new Set(attacks.map((one) => one.type))];

    const problems = await runAll(
      types.map(
        (one) => () =>
          plant({
            resources: grant.resources,
            type: one,
            except: except[one] ?? [],
            check: (planted) =>
              runAll(
                attacks.flatMap((attack) => {
                  if (attack.type !== one) {
                    return [];
                  }

                  return [() => attack.run(planted)];
                }),
              ),
          }),
      ),
    );

    return {
      text: `Planted one mistake after another into the rules of ${types.join(", ")}. One that is missed mostly needs one more object in \`rows\`.`,
      data: { types },
      problems,
    };
  },
};
