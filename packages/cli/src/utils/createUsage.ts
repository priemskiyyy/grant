import { COMMANDS } from "src/utils/COMMANDS";
import { FLAGS } from "src/utils/FLAGS";

const OUTRO = `It reads grant.config.ts, or the file behind --config:

  import { defineConfig } from "@priemskiyyy/grant-cli";
  import { grant } from "src/grant";

  export default defineConfig({ grant });

--json answers for a program.

Exits with 0 when no problem was found, with 1 when there was one, and with 2 when it could not do it.`;

const describeWord = (word: string) => {
  if (word.endsWith("?")) {
    return `[${word.slice(0, -1)}]`;
  }

  return `<${word}>`;
};

/** What there is to type, from the commands themselves. */
export const createUsage = () => {
  const lines = [...COMMANDS].map(([name, { words, options, says }]) => {
    const all = [
      name,
      ...words.map(describeWord),
      ...options.map((option) => `[${FLAGS[option]}]`),
    ];

    return `  grant ${all.join(" ")}\n      ${says}\n`;
  });

  return ["Usage:", "", ...lines, OUTRO].join("\n");
};
