import type { Options } from "src/types/Options";

/** How each option is typed. */
export const FLAGS = {
  runs: "--runs",
  seed: "--seed",
  row: "--row",
  isGuest: "--guest",
  isCheck: "--check",
} satisfies { [Name in keyof Required<Options>]: string };
