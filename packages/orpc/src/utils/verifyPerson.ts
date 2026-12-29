import { GrantError } from "@priemskiyyy/grant";
import type { Refusal } from "@priemskiyyy/grant";
import type { Check } from "src/types/internal/Check";
import type { Desk } from "src/types/internal/Desk";
import type { LooseContext } from "src/types/internal/LooseContext";

/** Whether the same person asks with the object in place. A guest has nothing under the name where your session would be, so only now it shows. */
export const verifyPerson = async (
  context: LooseContext,
  { person, name, action, row }: Check,
  who: Desk["who"],
): Promise<Refusal | null> => {
  const next = { ...context, [name]: row };

  // It may be an object of a class, and then `who` reads something that is not in the object itself.
  Object.setPrototypeOf(next, Reflect.getPrototypeOf(context));

  if ((await who(next)) === person) {
    return null;
  }

  if ((await who(context)) === person) {
    throw new GrantError(
      "name taken",
      `\`who\` looks for whoever asks under "${name}", and would find this object there. Give it another name: needs("${action}", find, { as: "found" }).`,
    );
  }

  // A session that ends in this moment, for example. Nobody can say who asks.
  return { status: "unavailable" };
};
