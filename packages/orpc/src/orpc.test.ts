import { isDefinedError, ORPCError, safe } from "@orpc/client";
import { call, os, type } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { Grant, GrantError } from "@priemskiyyy/grant";
import type { Loaded } from "@priemskiyyy/grant";
import { attack, attackFields, attackList } from "@priemskiyyy/grant/testing";
import { orpc } from "src/orpc";
import { refusals } from "src/refusals";
import { createServer } from "src/stories/createServer.fixture";
import type { Context } from "src/stories/createServer.fixture";
import { openTicket, resources, tickets } from "src/stories/desk.fixture";
import type { Person, Ticket } from "src/stories/desk.fixture";
import { describe, expect, test } from "vitest";

type Somebody = Loaded<typeof resources>;

const [first, second] = tickets;

if (first === undefined || second === undefined) {
  throw new Error("The desk has no tickets.");
}

const start = () => {
  const server = createServer();

  const sign = (name: string, loaded: Omit<Somebody, "who">, teams = ["t1"]) =>
    server.people.set(name, { who: { id: name, teams }, ...loaded });

  sign("agent", { held: [{ role: "agent", on: { type: "team", id: "t1" } }] });
  sign("admin", { held: [{ role: "admin", on: { type: "team", id: "t1" } }] });
  sign("robot", { held: [{ role: "robot", on: "everywhere" }] });
  sign("cy", { held: [{ role: "customer", on: "everywhere" }] });

  return { ...server, sign };
};

/** What went wrong, with everything that the client can read. */
const refuse = async (answer: Promise<unknown>) => {
  const { error } = await safe(answer);

  if (error instanceof ORPCError) {
    return { ...error.toJSON() };
  }

  return error;
};

const FORBIDDEN = {
  defined: true,
  code: "FORBIDDEN",
  status: 403,
  message: "Forbidden",
};

const NOT_FOUND = {
  defined: true,
  code: "NOT_FOUND",
  status: 404,
  message: "Not Found",
  data: { status: "notFound" },
};

const UNAVAILABLE = {
  defined: true,
  code: "SERVICE_UNAVAILABLE",
  status: 503,
  message: "Service Unavailable",
  data: { status: "unavailable" },
};

const SOMEBODY: Person = { id: "somebody", teams: ["t1"] };

describe("an attack on the handler", () => {
  /** The client of one person of `attack`. */
  const createEntrance = () => {
    const { grant, people, createClient } = createServer();

    const enter = ({ loaded }: { loaded: Somebody }) => {
      const { who } = loaded;

      if (who === null) {
        return createClient(null);
      }

      people.set(who.id, loaded);

      return createClient(who.id);
    };

    return { grant, enter };
  };

  test("everybody may do what the rules say, with every ticket", async () => {
    const { grant, enter } = createEntrance();

    const problems = await attack({
      grant,
      type: "ticket",
      who: SOMEBODY,
      rows: tickets,
      moves: {
        edit: [
          { state: "open" },
          { team: "t2" },
          { note: "x" },
          { isLocked: true },
        ],
      },
      ask: async ({ person, action, row, changes }) => {
        const client = enter(person);
        const { id } = row;

        const calls = {
          create: () => client.create(row),
          read: () => client.read({ id }),
          reply: () => client.reply({ id }),
          edit: () => client.edit({ id, changes: changes ?? {} }),
          delete: () => client.delete({ id }),
        };

        const { isSuccess } = await safe(calls[action]());

        return isSuccess;
      },
    });

    expect(problems).toEqual([]);
  });

  test("nobody sees more of a ticket, or more tickets", async () => {
    const { grant, enter } = createEntrance();

    const fields = await attackFields({
      grant,
      type: "ticket",
      who: SOMEBODY,
      action: "read",
      rows: tickets,
      ask: async ({ person, row }) => {
        const { data } = await safe(enter(person).read({ id: row.id }));

        return data ?? null;
      },
    });

    const list = await attackList({
      grant,
      type: "ticket",
      who: SOMEBODY,
      action: "read",
      rows: tickets,
      ask: async ({ person }) => {
        const found = await enter(person).list();

        return found.map(({ id }) => id);
      },
    });

    expect([...fields, ...list]).toEqual([]);
  });

  test("a procedure that forgot to ask is found", async () => {
    const grant = new Grant({ resources });

    const problems = await attack({
      grant,
      type: "ticket",
      who: SOMEBODY,
      rows: tickets,
      actions: ["delete"],
      ask: async () => {
        const forgotten = os.handler(() => "done");
        const { isSuccess } = await safe(call(forgotten, undefined));

        return isSuccess;
      },
    });

    expect(problems).toContain("a guest could delete k1");
    expect(problems).toContain("admin of another team could delete k1");
  });
});

describe("what a refusal says", () => {
  test("who may not see it hears the same as if it was not there", async () => {
    const { createClient, answers } = start();

    for (const who of [null, "robot", "cy"]) {
      const client = createClient(who);

      expect(await refuse(client.read({ id: second.id }))).toEqual(NOT_FOUND);
      expect(await refuse(client.read({ id: "nothing" }))).toEqual(NOT_FOUND);

      const [hidden, missing] = await Promise.all(
        answers.splice(0).map(async (answer) => ({
          text: await answer.text(),
          headers: [...answer.headers],
        })),
      );

      expect(hidden).toEqual(missing);
    }
  });

  test("who may see it and not do this hears why, and not who could", async () => {
    const { createClient } = start();

    expect(
      await refuse(createClient("agent").delete({ id: first.id })),
    ).toEqual({
      ...FORBIDDEN,
      data: { status: "forbidden", because: "role" },
    });
    expect(await refuse(createClient("agent").reply({ id: first.id }))).toEqual(
      { ...FORBIDDEN, data: { status: "forbidden", because: "row" } },
    );
    expect(
      await refuse(createClient("admin").delete({ id: second.id })),
    ).toEqual({
      ...FORBIDDEN,
      data: { status: "forbidden", because: "never", rule: "locked" },
    });
  });

  test("a change is refused for the field, and for the place where it leads", async () => {
    const { createClient } = start();

    const edit = (changes: Partial<Ticket>) =>
      createClient("agent").edit({ id: first.id, changes });

    expect(await refuse(edit({ isLocked: true }))).toEqual({
      ...FORBIDDEN,
      data: { status: "forbidden", because: "field", fields: ["isLocked"] },
    });
    expect(await refuse(edit({ team: "t2" }))).toEqual({
      ...FORBIDDEN,
      data: { status: "forbidden", because: "role" },
    });
    expect(await edit({ note: "x" })).toEqual({ ...first, note: "x" });
  });

  test("SERVICE_UNAVAILABLE when nobody knows, also for a list and for what is not there", async () => {
    const { createClient } = start();
    const client = createClient("nobody");

    expect(await refuse(client.list())).toEqual(UNAVAILABLE);
    expect(await refuse(client.read({ id: first.id }))).toEqual(UNAVAILABLE);
    expect(await refuse(client.read({ id: "nothing" }))).toEqual(UNAVAILABLE);
  });

  test("nothing is hidden where nobody can read, and where there is nothing yet", async () => {
    const { createClient } = start();
    const guest = createClient(null);

    const refused = {
      ...FORBIDDEN,
      data: { status: "forbidden", because: "role" },
    };

    expect(await refuse(guest.send())).toEqual(refused);
    expect(await refuse(guest.create({ team: "t1" }))).toEqual(refused);
  });

  test("no cache keeps it for somebody else, where a procedure can say so", async () => {
    const { createClient, answers, router } = start();

    await refuse(createClient(null).read({ id: first.id }));
    await refuse(createClient("nobody").list());
    await createClient("admin").read({ id: first.id });

    expect(
      answers.map((answer) => answer.headers.get("cache-control")),
    ).toEqual(["no-store", "no-store", null]);

    // The same without a plugin, and without HTTP.
    expect(
      await refuse(
        call(router.read, { id: first.id }, { context: { session: null } }),
      ),
    ).toEqual(NOT_FOUND);
  });
});

describe("the errors that a procedure names", () => {
  test("tell the client what is in them", async () => {
    const { createClient } = start();

    const { error } = await safe(
      createClient("admin").delete({ id: second.id }),
    );

    if (!isDefinedError(error) || error.code !== "FORBIDDEN") {
      throw new Error("The client does not know this error.");
    }

    expect(error.data.because).toBe("never");
  });

  test("are not mixed up with one of your own", async () => {
    const own = os
      .errors(refusals<typeof resources>())
      .input(type<object | undefined>())
      .handler(({ input }) => {
        throw new ORPCError("FORBIDDEN", { data: input });
      });

    for (const data of [undefined, {}, { status: "notFound" }]) {
      expect(await refuse(call(own, data))).toMatchObject({
        defined: false,
        code: "FORBIDDEN",
      });
    }
  });

  test("can be left out, and then the client has to look for itself", async () => {
    const { needs } = start();

    const remove = os
      .$context<Context>()
      .use(needs("ticket.delete", () => first));

    expect(
      await refuse(
        call(
          remove.handler(() => "done"),
          undefined,
          { context: { session: "agent" } },
        ),
      ),
    ).toEqual({
      ...FORBIDDEN,
      defined: false,
      data: { status: "forbidden", because: "role" },
    });
  });
});

describe("a call", () => {
  test("loads the rights for every check, and nobody keeps a role by sending slowly", async () => {
    const { createClient, countLoads, needs, sign } = start();

    await createClient("admin").delete({ id: first.id });

    expect(countLoads()).toBe(2);

    const send = async (change: () => void) => {
      let finish = (_: { note: string }) => {};

      const body = new Promise<{ note: string }>((resolve) => {
        finish = resolve;
      });

      let begin = () => {};

      const isRead = new Promise<void>((resolve) => {
        begin = resolve;
      });

      const edit = os
        .$context<Context>()
        .use(needs("ticket.read", () => first))
        .use(
          needs("ticket.edit", () => first, {
            changes: () => {
              begin();

              return body;
            },
          }),
        )
        .handler(({ context }) => context.changes.note);

      const answer = refuse(
        call(edit, undefined, { context: { session: "admin" } }),
      );

      await isRead;
      change();
      finish({ note: "x" });

      return answer;
    };

    expect(await send(() => {})).toBeNull();
    expect(await send(() => sign("admin", { held: [] }))).toMatchObject({
      code: "NOT_FOUND",
    });
  });

  test("does what it does with the rights of now, also for the checks that came first", async () => {
    const { needs, rights, sign } = start();

    const context = { session: "admin" };
    const base = os.$context<Context>();
    const remove = base.use(needs("ticket.delete", () => first));

    /** While the second check waits for whoever sends, the role is taken away. */
    const lose = () => {
      sign("admin", {
        held: [{ role: "agent", on: { type: "team", id: "t1" } }],
      });

      return first;
    };

    const both = remove
      .use(needs("ticket.read", lose, { as: "other" }))
      .handler(() => "deleted");

    const withList = remove
      .use(({ next }) => {
        lose();

        return next();
      })
      .use(rights)
      .handler(() => "deleted");

    const refused = {
      code: "FORBIDDEN",
      data: { status: "forbidden", because: "role" },
    };

    expect(await refuse(call(withList, undefined, { context }))).toMatchObject(
      refused,
    );

    sign("admin", {
      held: [{ role: "admin", on: { type: "team", id: "t1" } }],
    });

    expect(await refuse(call(both, undefined, { context }))).toMatchObject(
      refused,
    );
  });

  test("asks for whoever is there now, when a middleware found somebody else", async () => {
    const { needs } = start();

    const remove = os
      .$context<Context>()
      .use(needs("ticket.read", () => first))
      .use(({ next }) => next({ context: { session: "agent" } }))
      .use(needs("ticket.delete", () => first))
      .handler(() => "done");

    const context = { session: "admin" };

    expect(await refuse(call(remove, undefined, { context }))).toMatchObject({
      code: "FORBIDDEN",
    });

    // An admin looks at the screen of somebody else. That person never has to be an admin.
    const visit = os
      .$context<Context>()
      .use(needs("ticket.delete", () => first))
      .use(({ next }) => next({ context: { session: "agent" } }))
      .use(needs("ticket.read", () => first))
      .handler(() => "seen");

    expect(await call(visit, undefined, { context })).toBe("seen");
  });

  test("does everything with the object that was loaded last, also what was checked for the one before", async () => {
    const { needs } = start();

    const remove = os
      .$context<Context>()
      .use(needs("ticket.delete", () => first))
      // It waited for a stream, and meanwhile somebody locked the ticket.
      .use(
        needs("ticket.edit", () => ({ ...first, isLocked: true }), {
          changes: () => ({ note: "x" }),
        }),
      )
      .handler(() => "deleted");

    const context = { session: "admin" };

    expect(await refuse(call(remove, undefined, { context }))).toMatchObject({
      data: { status: "forbidden", because: "never", rule: "locked" },
    });
  });

  test("what the first person was allowed has to be true at the end, also when somebody else asks by then", async () => {
    const { needs, rights, people, sign } = start();

    const keep = () =>
      sign("admin", {
        held: [{ role: "admin", on: { type: "team", id: "t1" } }],
      });

    /** Another person asks for one ticket, for a list, and for both. */
    const visit = async (lose: () => void) => {
      const visited = os
        .$context<Context>()
        .use(needs("ticket.delete", () => first))
        .use(({ next }) => {
          lose();

          return next({ context: { session: "agent" } });
        });

      const read = visited.use(needs("ticket.read", () => first));
      const answers: unknown[] = [];

      for (const remove of [
        read.handler(() => "deleted"),
        visited.use(rights).handler(() => "deleted"),
        read.use(rights).handler(() => "deleted"),
      ]) {
        keep();
        answers.push(
          await refuse(
            call(remove, undefined, { context: { session: "admin" } }),
          ),
        );
      }

      return answers;
    };

    expect(await visit(keep)).toEqual([null, null, null]);
    expect(await visit(() => sign("admin", { held: [] }))).toMatchObject([
      { code: "NOT_FOUND" },
      { code: "NOT_FOUND" },
      { code: "NOT_FOUND" },
    ]);
    // Nobody knows any more, and that is never a yes.
    expect(await visit(() => people.delete("admin"))).toMatchObject([
      { code: "SERVICE_UNAVAILABLE" },
      { code: "SERVICE_UNAVAILABLE" },
      { code: "SERVICE_UNAVAILABLE" },
    ]);
  });

  test("stops loading when the visitor has left", async () => {
    const signals: AbortSignal[] = [];
    const visit = new AbortController();

    const grant = new Grant({
      resources,
      adapter: {
        load: async ({ signal }) => {
          signals.push(signal);

          return { revision: 1, who: null, held: [] };
        },
      },
    });

    const { rights } = orpc({ grant, who: () => "ada" });

    await call(
      os.use(rights).handler(() => "ok"),
      undefined,
      { signal: visit.signal },
    );
    visit.abort();

    expect(signals.map(({ aborted }) => aborted)).toEqual([true]);
  });

  test("an object without a field that a rule looks at is a mistake of the server, and no answer", async () => {
    const { needs } = start();
    const half: Ticket = { ...openTicket };

    Reflect.deleteProperty(half, "isLocked");

    const remove = os
      .$context<Context>()
      .use(needs("ticket.delete", () => half))
      .handler(() => "done");

    await expect(
      call(remove, undefined, { context: { session: "admin" } }),
    ).rejects.toThrow(GrantError);

    const request = new Request("http://desk.test/remove", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });

    const { response } = await new RPCHandler({ remove }).handle(request, {
      context: { session: "admin" },
    });

    // Over HTTP nobody reads what it was.
    expect(await response?.json()).toEqual({
      json: {
        defined: false,
        code: "INTERNAL_SERVER_ERROR",
        status: 500,
        message: "Internal server error",
      },
    });
  });
});

describe("the names of what a procedure gets", () => {
  const ada: Person = { id: "ada", teams: [] };
  const findBob = (): Person => ({ id: "bob", teams: [] });

  const startPeople = () => {
    const { grant, sign } = start();

    sign("ada", { held: [] });

    return grant;
  };

  test("nobody becomes the person who was found", async () => {
    // The types would refuse it, if they knew what this app keeps.
    const { needs } = orpc({ grant: startPeople(), who: () => "ada" });

    const read = os
      .use(({ next }) => next({ context: { person: ada } }))
      .use(needs("person.read", findBob))
      .handler(({ context }) => context.person.id);

    await expect(call(read, undefined)).rejects.toThrow(
      'Grant: your context has "person" already, and a procedure could not tell them apart. Give this one another name: needs(action, find, { as: "found" }).',
    );
  });

  test("and also no guest does, who has nobody there", async () => {
    type Names = { [name: string]: unknown };

    const { needs } = orpc({
      grant: startPeople(),
      who: ({ person }: Names) => {
        if (person === undefined) {
          return null;
        }

        return "bob";
      },
    });

    const rename = os
      .$context<Names>()
      .use(needs("person.read", findBob))
      .handler(() => "renamed");

    await expect(call(rename, undefined, { context: {} })).rejects.toThrow(
      'Grant: `who` looks for whoever asks under "person", and would find this object there. Give it another name: needs("person.read", find, { as: "found" }).',
    );
  });

  test("unavailable when somebody else asks and the object is not the reason, because then nobody can say who it is", async () => {
    const { grant } = start();
    const sessions = ["admin"];

    const { needs } = orpc({ grant, who: () => sessions.shift() ?? null });

    const read = os
      .use(needs("ticket.read", () => first))
      .handler(() => "read");

    expect(await refuse(call(read, undefined))).toMatchObject({
      code: "SERVICE_UNAVAILABLE",
    });
  });

  test("a context may be an object of a class", async () => {
    // `who` finds the getter, and a copy of the object has none.
    class Visit {
      get session() {
        return "admin";
      }
    }

    const { needs } = orpc({
      grant: start().grant,
      who: ({ session }: Visit) => session,
    });

    const read = os
      .$context<Visit>()
      .use(needs("ticket.read", () => first))
      .handler(() => "read");

    expect(await call(read, undefined, { context: new Visit() })).toBe("read");
  });

  test("one name is one object, and what was checked for one is not done with the other", async () => {
    const { needs, sign } = start();

    sign("admin", { held: [{ role: "admin", on: "everywhere" }] });

    const own = { ...first, id: "k3", team: "t1" };
    const context = { session: "admin" };
    const base = os.$context<Context>();

    const move = base
      .use(needs("ticket.delete", () => first))
      .use(needs("ticket.read", () => own))
      .handler((given) => `deleted ${given.context.ticket.id}`);

    const named = base
      .use(needs("ticket.delete", () => first))
      .use(needs("ticket.read", () => own, { as: "into" }))
      .handler((given) => [given.context.ticket.id, given.context.into.id]);

    // Two rows of two tables can have the same id. The types see it only when the two look different.
    const mixed = base
      .use(needs("ticket.read", () => first, { as: "found" }))
      .use(needs("webhook.send", () => ({ ...first }), { as: "found" }))
      .handler(() => "sent");

    const nameless = base
      .use(needs("ticket.create", () => ({ team: "t1" })))
      .use(needs("ticket.create", () => ({ team: "t1" })))
      .handler(() => "created");

    // The same one, and the database was asked twice. Something else may stand between the two.
    const again = base
      .use(needs("ticket.read", () => ({ ...first })))
      .use(needs("ticket.read", () => own, { as: "into" }))
      .use(needs("ticket.delete", () => ({ ...first })))
      .handler(() => "deleted");

    await expect(call(move, undefined, { context })).rejects.toThrow(
      'Grant: "ticket" is another object already',
    );
    await expect(call(nameless, undefined, { context })).rejects.toThrow(
      'Grant: "ticket" is another object already',
    );
    await expect(call(mixed, undefined, { context })).rejects.toThrow(
      'Grant: "found" is another object already',
    );

    expect(await call(named, undefined, { context })).toEqual(["k1", "k3"]);
    expect(await call(again, undefined, { context })).toBe("deleted");
  });

  test("with a name of its own, both are there, also for a second check", async () => {
    const { needs } = orpc({
      grant: startPeople(),
      who: (context: { person: Person }) => context.person.id,
    });

    const base = os
      .$context<{ person: Person }>()
      .use(needs("person.read", findBob, { as: "found" }));

    const context = { person: ada };

    const read = base
      .use(needs("person.read", findBob, { as: "found" }))
      .handler((given) => [given.context.person.id, given.context.found.id]);

    const rename = base
      .use(needs("person.rename", findBob, { as: "found" }))
      .handler(() => "done");

    expect(await call(read, undefined, { context })).toEqual(["ada", "bob"]);
    expect(await refuse(call(rename, undefined, { context }))).toMatchObject({
      data: { status: "forbidden", because: "row" },
    });
  });

  test("and changes are for the object that they were checked for", async () => {
    const { needs } = start();

    const context = { session: "admin" };
    const base = os.$context<Context>();
    const own = { ...first, id: "k3" };
    const same = { note: "x" };

    const edit = (readFirst: () => object, readNext: () => object) =>
      base
        .use(needs("ticket.edit", () => first, { changes: readFirst }))
        .use(
          needs("ticket.edit", () => own, { changes: readNext, as: "other" }),
        )
        .handler((given) => given.context.changes);

    const different = edit(
      () => ({ note: "x" }),
      () => ({ note: "y" }),
    );

    await expect(call(different, undefined, { context })).rejects.toThrow(
      'Grant: an earlier check has other "changes" already',
    );

    const together = edit(
      () => same,
      () => same,
    );

    expect(await call(together, undefined, { context })).toBe(same);
  });

  test("a procedure that calls another one with its own context starts there with no checks", async () => {
    const { needs } = start();
    const base = os.$context<Context>();

    const read = base
      .use(needs("ticket.read", () => second))
      .handler(({ context }) => context.ticket.id);

    const remove = base
      .use(needs("ticket.delete", () => first))
      .handler(async ({ context }) => [
        context.ticket.id,
        await call(read, undefined, { context }),
      ]);

    expect(
      await call(remove, undefined, { context: { session: "admin" } }),
    ).toEqual(["k1", "k2"]);
  });

  test("a procedure may call itself for what is inside, also through one without a check", async () => {
    const { needs } = start();
    const base = os.$context<Context>();

    const inside = new Map([
      ["k1", ["k3"]],
      ["k3", ["k4"]],
    ]);

    const removed: string[] = [];

    const remove = base
      .input(type<{ id: string }>())
      .use(needs("ticket.delete", ({ input }) => ({ ...first, ...input })))
      .handler(async ({ context, input }): Promise<void> => {
        for (const id of inside.get(input.id) ?? []) {
          await call(removeAll, { ids: [id] }, { context });
          await call(remove, { id }, { context });
        }

        removed.push(context.ticket.id);
      });

    const removeAll = base
      .input(type<{ ids: string[] }>())
      .handler(async ({ context, input }): Promise<void> => {
        for (const id of input.ids) {
          await call(remove, { id }, { context });
        }
      });

    await call(remove, { id: "k1" }, { context: { session: "admin" } });

    expect(new Set(removed)).toEqual(new Set(["k1", "k3", "k4"]));
  });

  test("the names of Grant are for Grant", () => {
    const { needs } = start();

    const find = () => first;

    // The types say so as well, and a cast or plain JavaScript knows nothing of them.
    for (const as of ["rights", "changes"]) {
      expect(() => {
        Reflect.apply(needs, undefined, ["ticket.read", find, { as }]);
      }).toThrow(`Grant: a procedure finds something else under "${as}".`);
    }
  });

  test("`rights` and `changes` of your own are not replaced", async () => {
    const { needs, rights } = orpc({
      grant: new Grant({ resources }),
      who: () => null,
    });

    // The types would refuse these as well, if they knew.
    const mine = {
      rights: { context: { rights: "mine" } },
      changes: { context: { changes: "mine" } },
    };

    const list = os
      .$context<object>()
      .use(rights)
      .handler(() => "done");

    const edit = os
      .$context<object>()
      .use(
        needs("ticket.edit", () => first, { changes: () => ({ note: "x" }) }),
      )
      .handler(() => "done");

    await expect(call(list, undefined, mine.rights)).rejects.toThrow(
      '"rights" already',
    );
    await expect(call(edit, undefined, mine.changes)).rejects.toThrow(
      '"changes" already',
    );
  });
});
