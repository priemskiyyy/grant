import type { Options } from "src/types/Options";

/** What somebody typed behind `grant`, still without a meaning. */
export type Order = {
  name: string | undefined;
  words: string[];
  options: Options;
  /** The file with your Grant, when it has another name. */
  config: string | null;
  isJson: boolean;
  isHelp: boolean;
};
