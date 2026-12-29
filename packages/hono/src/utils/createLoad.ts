import type { Outcome, Resources } from "@priemskiyyy/grant";
import type { Context } from "hono";
import type { Desk } from "src/types/internal/Desk";
import type { LooseEnv } from "src/types/internal/LooseEnv";
import type { LooseOptions } from "src/types/internal/LooseOptions";

const createKnown = () => new Map<string | null, Promise<Outcome<Resources>>>();

/**
 * Loads the rights once for a request and a person, however many checks stand in front of the route.
 *
 * A request with a body loads them for every check. Whoever sends it decides how long that takes, and any check may have waited for it. Nobody can see which one did: a body that is read from a copy looks unread, and one that is still on its way looks read.
 */
export const createLoad = ({
  grant,
}: Pick<LooseOptions, "grant">): Desk["load"] => {
  const requests = new WeakMap<
    Context<LooseEnv>,
    ReturnType<typeof createKnown>
  >();

  return (context, person) => {
    const known = requests.get(context) ?? createKnown();

    const { signal, body } = context.req.raw;
    const before = known.get(person);

    if (before !== undefined && body === null) {
      return before;
    }

    const loading = grant.for(person, { signal });

    requests.set(context, known.set(person, loading));

    return loading;
  };
};
