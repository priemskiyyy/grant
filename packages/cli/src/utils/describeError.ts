import { inspect } from "node:util";
import { GrantError } from "@priemskiyyy/grant";
import { CommandError } from "src/utils/CommandError";

/** With the place where it happened, as a config may import a hundred files. What Grant refuses says enough itself. */
export const describeError = (error: unknown) => {
  if (error instanceof CommandError || error instanceof GrantError) {
    return error.message;
  }

  if (error instanceof Error && error.cause !== undefined) {
    return `${error.message}\n\n${inspect(error.cause)}`;
  }

  return inspect(error);
};
