import { GrantError } from "@priemskiyyy/grant";
import type { Refusal } from "@priemskiyyy/grant";
import type { Context } from "hono";
import type { Check } from "src/types/internal/Check";
import type { Desk } from "src/types/internal/Desk";
import type { LooseEnv } from "src/types/internal/LooseEnv";

/** Gives the route its object, as long as the same person asks with it in place. A guest has nothing under the name where your session would be, so only now it shows. */
export const hand = async (
  context: Context<LooseEnv>,
  { person, name, action, row }: Check,
  who: Desk["who"],
): Promise<Refusal | null> => {
  const before = context.get(name);
  let isSame = false;

  context.set(name, row);

  try {
    isSame = (await who(context)) === person;
  } finally {
    // Also when `who` cannot read this object. A middleware such as `some` catches a mistake and goes on, and the next check would ask for the wrong person.
    if (!isSame) {
      context.set(name, before);
    }
  }

  if (isSame) {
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
