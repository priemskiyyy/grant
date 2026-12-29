import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import type { Io } from "src/types/Io";
import { CommandError } from "src/utils/CommandError";

const NAMES = ["ts", "mts", "js", "mjs"].map(
  (ending) => `grant.config.${ending}`,
);

type Places = {
  stdout: Writable;
  stderr: Writable;
  /** Told the folder of your config, before anything of it is loaded. */
  prepare: (folder: string) => void;
};

/** The two places to write to, and the files as they are seen from the folder of your config. */
export const createIo = (
  start: string,
  { stdout, stderr, prepare }: Places,
): Io => {
  let folder = start;

  return {
    out: (text) => {
      stdout.write(`${text}\n`);
    },
    err: (text) => {
      stderr.write(`${text}\n`);
    },
    load: async (name) => {
      const names = name === null ? NAMES : [name];

      const file = names
        .map((one) => path.resolve(start, one))
        .find(existsSync);

      if (file === undefined) {
        throw new CommandError(
          `There is no ${name ?? NAMES[0]} in ${start}. \`grant --help\` shows one.`,
        );
      }

      folder = path.dirname(file);
      prepare(folder);

      try {
        const loaded: unknown = await import(pathToFileURL(file).href);

        return loaded;
      } catch (error) {
        throw new Error(`${path.basename(file)} could not be loaded.`, {
          cause: error,
        });
      }
    },
    read: (file) => {
      const place = path.resolve(folder, file);

      if (!existsSync(place)) {
        return null;
      }

      return readFileSync(place, "utf8");
    },
    write: (file, text) => {
      writeFileSync(path.resolve(folder, file), text);
    },
  };
};
