import { GrantError } from "src/errors/GrantError";

/** A mistake in the rules. Found when the app starts, and not by the first person it hits. */
export const refuse = (message: string): never => {
  throw new GrantError("bad resources", message);
};
