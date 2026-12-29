import { session } from "src/session";

/** Says who is asking. A phone sends this itself, because it has no cookies that a browser would send. */
export const readHeaders = (): { [name: string]: string } => {
  if (session.person === null) {
    return {};
  }

  return { "x-person": session.person };
};
