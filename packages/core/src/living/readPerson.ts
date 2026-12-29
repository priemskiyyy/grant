import { readHeld } from "src/living/readHeld";
import { readWho } from "src/living/readWho";
import { refuseRights } from "src/living/refuseRights";
import type { Person } from "src/types/Person";
import { isRecord } from "src/utils/isRecord";

/** Reads what is known about one person. It comes from a database or from a network, and there a type is only a hope. */
export const readPerson = (loaded: unknown): Person => {
  if (!isRecord(loaded) || !Array.isArray(loaded.held)) {
    return refuseRights("rights are { who, held }, and `held` is a list.");
  }

  return {
    who: readWho(loaded.who),
    held: loaded.held.map((held: unknown, index) =>
      readHeld(held, `held[${index}]`),
    ),
  };
};
