import type { GrantConfig } from "src/types/GrantConfig";
import type { Io } from "src/types/Io";
import type { Options } from "src/types/Options";
import type { Report } from "src/types/Report";

export type Command = {
  /** What stands behind its name, in this order. */
  words: string[];
  /** Which options mean something to it. */
  options: (keyof Options)[];
  /** What it does, in one line. */
  says: string;
  run: (given: {
    words: string[];
    options: Options;
    config: GrantConfig;
    io: Io;
  }) => Report | Promise<Report>;
};
