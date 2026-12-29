import { GrantError } from "src/errors/GrantError";

/** What came from outside does not say who holds what. Nobody guesses, because a guess is a right. */
export const refuseRights = (message: string): never => {
  throw new GrantError("bad rights", message);
};
