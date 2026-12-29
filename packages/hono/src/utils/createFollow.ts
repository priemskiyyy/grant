import { GrantError } from "@priemskiyyy/grant";
import type { Context } from "hono";
import type { Desk } from "src/types/internal/Desk";
import type { LooseEnv } from "src/types/internal/LooseEnv";
import type { Trail } from "src/types/internal/Trail";

const createTrail = (): Trail => ({ names: new Set(), checks: [] });

const describeWay = (name: string) => {
  if (name === "rights" || name === "changes") {
    return "Give yours another name, and use one `hono()` for the whole app.";
  }

  return 'Give this one another name: needs(action, find, { as: "found" }).';
};

/** Remembers what stands in front of a route, and which names are taken by that. */
export const createFollow = (): Desk["follow"] => {
  const requests = new WeakMap<Context<LooseEnv>, Trail>();

  return (context, names) => {
    const trail = requests.get(context) ?? createTrail();

    for (const name of names) {
      if (!trail.names.has(name) && context.get(name) !== undefined) {
        throw new GrantError(
          "name taken",
          `your app has a variable "${name}" already, and a route could not tell them apart. ${describeWay(name)}`,
        );
      }
    }

    requests.set(context, trail);

    return trail;
  };
};
