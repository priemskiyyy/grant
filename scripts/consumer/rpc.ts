import { isDefinedError, safe } from "@orpc/client";
import { createRouterClient, os, type } from "@orpc/server";
import { orpc, refusals } from "@priemskiyyy/grant-orpc";
import { grant, locked, mine } from "./grant.ts";
import type { resources } from "./grant.ts";

type Context = { person: string | null };

// Without a type of its own, so that a declaration has to name what it is.
export const { needs, rights } = orpc({
  grant,
  who: ({ person }: Context) => person,
});

const router = {
  list: os
    .$context<Context>()
    .use(rights)
    .handler(({ context }) => context.rights.folder.delete.ever()),
  remove: os
    .$context<Context>()
    .errors(refusals<typeof resources, "folder.delete">())
    .input(type<{ id: string }>())
    .use(
      needs("folder.delete", ({ input }) =>
        [mine, locked].find(({ id }) => id === input.id),
      ),
    )
    .handler(({ context }) => context.folder.id),
};

const ask = async (person: string | null, id: string) => {
  const client = createRouterClient(router, { context: { person } });
  const { error, data } = await safe(client.remove({ id }));

  if (isDefinedError(error)) {
    return error.data;
  }

  return data;
};

console.log(
  JSON.stringify([
    await ask("ada", mine.id),
    await ask("ada", locked.id),
    await ask("bob", mine.id),
    await ask(null, mine.id),
  ]),
);
