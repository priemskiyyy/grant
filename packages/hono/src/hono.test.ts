import { Grant } from "@priemskiyyy/grant";
import type { Loaded } from "@priemskiyyy/grant";
import { attack, attackFields, attackList } from "@priemskiyyy/grant/testing";
import { Hono } from "hono";
import { some } from "hono/combine";
import type { Context, MiddlewareHandler } from "hono";
import { HonoRequest } from "hono/request";
import { hono } from "src/hono";
import { createServer } from "src/stories/createServer.fixture";
import type { Env } from "src/stories/createServer.fixture";
import { openTicket, resources, tickets } from "src/stories/desk.fixture";
import type { Person, Ticket } from "src/stories/desk.fixture";
import { createSlowBody } from "src/stories/createSlowBody.fixture";
import { listen } from "src/stories/listen.fixture";
import { describe, expect, onTestFinished, test } from "vitest";

type Somebody = Loaded<typeof resources>;

const [first, second] = tickets.map(({ id }) => id);

const start = () => {
  const server = createServer();

  const send = async (
    who: string | null,
    path: string,
    { method = "GET", body }: { method?: string; body?: object } = {},
    app: { request: Hono["request"] } = server.app,
  ) => {
    const response = await app.request(path, {
      method,
      headers: who === null ? {} : { "x-session": who },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });

    return { status: response.status, text: await response.text(), response };
  };

  const sign = (name: string, loaded: Omit<Somebody, "who">, teams = ["t1"]) =>
    server.people.set(name, { who: { id: name, teams }, ...loaded });

  sign("agent", { held: [{ role: "agent", on: { type: "team", id: "t1" } }] });
  sign("admin", { held: [{ role: "admin", on: { type: "team", id: "t1" } }] });
  sign("robot", { held: [{ role: "robot", on: "everywhere" }] });
  sign("cy", { held: [{ role: "customer", on: "everywhere" }] });

  return { ...server, send, sign };
};

const REQUESTS = {
  create: { method: "POST", path: () => "/tickets" },
  read: { method: "GET", path: (id: string) => `/tickets/${id}` },
  reply: { method: "POST", path: (id: string) => `/tickets/${id}/reply` },
  edit: { method: "PATCH", path: (id: string) => `/tickets/${id}` },
  delete: { method: "DELETE", path: (id: string) => `/tickets/${id}` },
};

/** Sends one person of `attack` over a real port. */
const createSender = async () => {
  const { app, grant, people } = createServer();
  const { url, close } = await listen(app.fetch);

  onTestFinished(() => {
    close();
  });

  const send = (
    { loaded }: { loaded: Somebody },
    path: string,
    { method = "GET", body }: { method?: string; body?: object } = {},
  ) => {
    const { who } = loaded;

    if (who !== null) {
      people.set(who.id, loaded);
    }

    return fetch(`${url}${path}`, {
      method,
      headers: who === null ? {} : { "x-session": who.id },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  };

  return { app, grant, send };
};

/** Whoever asks from here on. */
const as =
  (session: string): MiddlewareHandler<Env> =>
  async (context, next) => {
    context.set("session", session);
    await next();
  };

const SOMEBODY: Person = { id: "somebody", teams: ["t1"] };

const isObject = (value: unknown): value is object =>
  typeof value === "object" && value !== null;

describe("an attack over a real port", () => {
  test("everybody may do what the rules say, with every ticket", async () => {
    const { grant, send } = await createSender();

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
        const { method, path } = REQUESTS[action];

        const response = await send(person, path(row.id), {
          method,
          ...(action === "create" && { body: row }),
          ...(action === "edit" && { body: changes ?? {} }),
        });

        return response.ok;
      },
    });

    expect(problems).toEqual([]);
  });

  test("nobody sees more of a ticket, or more tickets", async () => {
    const { grant, send } = await createSender();

    const fields = await attackFields({
      grant,
      type: "ticket",
      who: SOMEBODY,
      action: "read",
      rows: tickets,
      ask: async ({ person, row }) => {
        const response = await send(person, `/tickets/${row.id}`);
        const body: unknown = await response.json();

        if (!response.ok || !isObject(body)) {
          return null;
        }

        return body;
      },
    });

    const list = await attackList({
      grant,
      type: "ticket",
      who: SOMEBODY,
      action: "read",
      rows: tickets,
      ask: async ({ person }) => {
        const response = await send(person, "/tickets");
        const text = await response.text();

        return text.match(/k\d/g) ?? [];
      },
    });

    expect([...fields, ...list]).toEqual([]);
  });

  test("a route that forgot to ask is found", async () => {
    const grant = new Grant({ resources });

    const app = new Hono().delete("/tickets/:id", (context) =>
      context.json({ done: true }),
    );

    const problems = await attack({
      grant,
      type: "ticket",
      who: SOMEBODY,
      rows: tickets,
      actions: ["delete"],
      ask: async ({ row }) => {
        const { ok } = await app.request(`/tickets/${row.id}`, {
          method: "DELETE",
        });

        return ok;
      },
    });

    expect(problems).toContain("a guest could delete k1");
    expect(problems).toContain("admin of another team could delete k1");
  });
});

describe("what a refusal says", () => {
  test("who may not see it hears the same as if it was not there", async () => {
    const { send } = start();

    for (const who of [null, "robot", "cy"]) {
      const hidden = await send(who, `/tickets/${second}`);
      const missing = await send(who, "/tickets/nothing");

      expect(hidden).toMatchObject({
        status: 404,
        text: '{"status":"notFound"}',
      });
      expect(missing).toMatchObject({ status: 404, text: hidden.text });
      expect([...missing.response.headers]).toEqual([
        ...hidden.response.headers,
      ]);
    }
  });

  test("who may see it and not do this hears why, and not who could", async () => {
    const { send } = start();
    const remove = { method: "DELETE" };

    expect(await send("agent", `/tickets/${first}`, remove)).toMatchObject({
      status: 403,
      text: '{"status":"forbidden","because":"role"}',
    });
    expect(
      await send("agent", `/tickets/${first}/reply`, { method: "POST" }),
    ).toMatchObject({
      status: 403,
      text: '{"status":"forbidden","because":"row"}',
    });
    expect(await send("admin", `/tickets/${second}`, remove)).toMatchObject({
      status: 403,
      text: '{"status":"forbidden","because":"never","rule":"locked"}',
    });
  });

  test("a change is refused for the field, and for the place where it leads", async () => {
    const { send } = start();
    const edit = (body: object) => ({ method: "PATCH", body });

    expect(
      await send("agent", `/tickets/${first}`, edit({ isLocked: true })),
    ).toMatchObject({
      status: 403,
      text: '{"status":"forbidden","because":"field","fields":["isLocked"]}',
    });
    expect(
      await send("agent", `/tickets/${first}`, edit({ team: "t2" })),
    ).toMatchObject({
      status: 403,
      text: '{"status":"forbidden","because":"role"}',
    });
    expect(
      await send("agent", `/tickets/${first}`, edit({ note: "x" })),
    ).toMatchObject({ status: 200 });
  });

  test("503 when nobody knows, also for a list and for what is not there", async () => {
    const { send } = start();

    for (const path of ["/tickets", `/tickets/${first}`, "/tickets/nothing"]) {
      expect(await send("nobody", path)).toMatchObject({
        status: 503,
        text: '{"status":"unavailable"}',
      });
    }
  });

  test("no cache keeps it for somebody else", async () => {
    const { send } = start();

    for (const who of [null, "nobody"]) {
      const { response } = await send(who, `/tickets/${first}`);

      expect(response.headers.get("cache-control")).toBe("no-store");
    }
  });

  test("nothing is hidden where nobody can read, and where there is nothing yet", async () => {
    const { send, needs } = start();

    const app = new Hono<Env>()
      .use(async (context, next) => {
        context.set("session", null);
        await next();
      })
      .post(
        "/webhooks",
        needs("webhook.send", () => ({ id: "w1" })),
        (context) => context.json({ done: true }),
      );

    const refused = {
      status: 403,
      text: '{"status":"forbidden","because":"role"}',
    };

    expect(
      await send(null, "/webhooks", { method: "POST" }, app),
    ).toMatchObject(refused);
    expect(
      await send(null, "/tickets", { method: "POST", body: { team: "t1" } }),
    ).toMatchObject(refused);
  });
});

describe("a request", () => {
  test("loads the rights once, however many checks there are", async () => {
    const { send, countLoads } = start();

    await send("admin", `/tickets/${first}`, { method: "DELETE" });

    expect(countLoads()).toBe(1);

    await send("admin", `/tickets/${first}`, { method: "DELETE" });

    expect(countLoads()).toBe(2);
  });

  test.each([
    ["the body is a change", "PATCH", `/tickets/${first}`, { note: "x" }],
    [
      "the body is the object",
      "POST",
      "/tickets",
      { ...openTicket, id: "new" },
    ],
    ["it was asked before the body", "PUT", "/twice", { note: "x" }],
    [
      "the body is the object, after another question",
      "PUT",
      "/new",
      { ...openTicket, id: "new" },
    ],
    ["the body is read from a copy", "PUT", "/copy", { note: "x" }],
    ["somebody else began to read", "PUT", "/begun", { note: "x" }],
    [
      "the body is the object, and read from a copy",
      "PUT",
      "/new/copy",
      { ...openTicket, id: "new" },
    ],
    [
      "the body is the object, and somebody else began to read",
      "PUT",
      "/new/begun",
      { ...openTicket, id: "new" },
    ],
  ])(
    "nobody keeps a role by sending slowly: %s",
    async (_, method, path, body) => {
      const { app, needs, sign } = start();

      const find = () => openTicket;
      let begun = Promise.resolve({});

      const finishRoute = (context: Context) => context.json({ done: true });

      const begin = async (context: Context, next: () => Promise<void>) => {
        begun = context.req.json();
        await next();
      };

      app
        .put(
          "/twice",
          needs("ticket.read", find),
          needs("ticket.edit", find, {
            changes: (context) => context.req.json(),
          }),
          finishRoute,
        )
        .put(
          "/new",
          needs("ticket.read", find),
          needs(
            "ticket.create",
            async (context): Promise<Partial<Ticket>> => context.req.json(),
            { as: "created" },
          ),
          finishRoute,
        )
        .put(
          "/copy",
          needs("ticket.read", find),
          needs("ticket.edit", find, {
            changes: (context) =>
              new HonoRequest(context.req.raw.clone()).json(),
          }),
          finishRoute,
        )
        .put(
          "/begun",
          begin,
          needs("ticket.read", find),
          needs("ticket.edit", find, { changes: () => begun }),
          finishRoute,
        )
        .put(
          "/new/copy",
          needs("ticket.read", find),
          needs(
            "ticket.create",
            (context): Promise<Partial<Ticket>> =>
              new HonoRequest(context.req.raw.clone()).json(),
            { as: "created" },
          ),
          finishRoute,
        )
        .put(
          "/new/begun",
          begin,
          needs("ticket.read", find),
          needs("ticket.create", (): Promise<Partial<Ticket>> => begun, {
            as: "created",
          }),
          finishRoute,
        );

      const send = async (change: () => void) => {
        const { init, isRead, finish } = createSlowBody(body);

        const response = app.request(path, {
          method,
          headers: { "x-session": "admin" },
          ...init,
        });

        await isRead;
        // What the server can do without a body is done by then.
        await new Promise((resolve) => {
          setImmediate(resolve);
        });
        change();
        await finish();

        return (await response).status;
      };

      expect(await send(() => {})).toBe(200);
      expect(await send(() => sign("admin", { held: [] }))).toBeGreaterThan(
        400,
      );
    },
  );

  test("asks for whoever is there now, when a middleware found somebody else", async () => {
    const { needs, send } = start();
    const find = () => openTicket;

    const app = new Hono<Env>().delete(
      "/",
      as("admin"),
      needs("ticket.read", find),
      as("agent"),
      needs("ticket.delete", find),
      (context) => context.json({ done: true }),
    );

    expect(await send(null, "/", { method: "DELETE" }, app)).toMatchObject({
      status: 403,
    });

    // An admin looks at the screen of somebody else. That person never has to be an admin.
    const visit = new Hono<Env>().get(
      "/",
      as("admin"),
      needs("ticket.delete", find),
      as("agent"),
      needs("ticket.read", find),
      (context) => context.text("seen"),
    );

    expect(await send(null, "/", {}, visit)).toMatchObject({ text: "seen" });
  });

  test("does what it does with the rights of now, also for the checks that came first", async () => {
    const { needs, rights, send, sign } = start();

    const hold = (role: "admin" | "agent") =>
      sign("admin", { held: [{ role, on: { type: "team", id: "t1" } }] });

    const find = () => openTicket;

    /** While the second check waits for whoever sends, the role is taken away. */
    const lose = () => {
      hold("agent");

      return openTicket;
    };

    const app = new Hono<Env>()
      .use(as("admin"))
      .put(
        "/both",
        needs("ticket.delete", find),
        needs("ticket.read", lose, { as: "other" }),
        (context) => context.text("deleted"),
      )
      .put(
        "/list",
        needs("ticket.delete", find),
        async (_, next) => {
          lose();
          await next();
        },
        rights,
        (context) => context.text("deleted"),
      );

    for (const path of ["/both", "/list"]) {
      hold("admin");

      expect(
        await send(null, path, { method: "PUT", body: {} }, app),
      ).toMatchObject({
        status: 403,
        text: '{"status":"forbidden","because":"role"}',
      });
    }
  });

  test("does everything with the object that was loaded last, also what was checked for the one before", async () => {
    const { needs, send } = start();

    const app = new Hono<Env>().use(as("admin")).put(
      "/",
      needs("ticket.delete", () => openTicket),
      // It waited for the body, and meanwhile somebody locked the ticket.
      needs("ticket.edit", () => ({ ...openTicket, isLocked: true }), {
        changes: () => ({ note: "x" }),
      }),
      (context) => context.text("deleted"),
    );

    expect(
      await send(null, "/", { method: "PUT", body: {} }, app),
    ).toMatchObject({
      status: 403,
      text: '{"status":"forbidden","because":"never","rule":"locked"}',
    });
  });

  test("what the first person was allowed has to be true at the end, also when somebody else asks by then", async () => {
    const { needs, rights, people, send, sign } = start();

    const keep = () =>
      sign("admin", {
        held: [{ role: "admin", on: { type: "team", id: "t1" } }],
      });

    /** Another person asks for one ticket, for a list, and for both. */
    const visit = async (lose: () => void) => {
      const statuses: number[] = [];

      const app = new Hono<Env>()
        .use(
          as("admin"),
          needs("ticket.delete", () => openTicket),
          as("agent"),
          async (_, next) => {
            lose();
            await next();
          },
        )
        .put(
          "/one",
          needs("ticket.read", () => openTicket),
          (context) => context.text("deleted"),
        )
        .put("/list", rights, (context) => context.text("deleted"))
        .put(
          "/both",
          needs("ticket.read", () => openTicket),
          rights,
          (context) => context.text("deleted"),
        );

      for (const path of ["/one", "/list", "/both"]) {
        keep();

        const init = { method: "PUT", body: {} };
        const { status } = await send(null, path, init, app);

        statuses.push(status);
      }

      return statuses;
    };

    expect(await visit(keep)).toEqual([200, 200, 200]);
    expect(await visit(() => sign("admin", { held: [] }))).toEqual([
      404, 404, 404,
    ]);
    // Nobody knows any more, and that is never a yes.
    expect(await visit(() => people.delete("admin"))).toEqual([503, 503, 503]);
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

    const { rights } = hono({ grant, who: () => "ada" });
    const app = new Hono().get("/", rights, (context) => context.text("ok"));

    await app.request("/", { signal: visit.signal });
    visit.abort();

    expect(signals.map(({ aborted }) => aborted)).toEqual([true]);
  });
});

describe("the names of what a route gets", () => {
  type Session = { Variables: { person: Person } };

  const ada: Person = { id: "ada", teams: [] };
  const findBob = (): Person => ({ id: "bob", teams: [] });

  const createPeopleApp = () =>
    new Hono<Session>()
      .onError((error, context) => context.text(error.message, 500))
      .use(async (context, next) => {
        context.set("person", ada);
        await next();
      });

  test("nobody becomes the person who was found", async () => {
    const { grant, send, sign } = start();

    sign("ada", { held: [] });

    // The types would refuse it, if they knew what this app keeps.
    const { needs } = hono({ grant, who: () => "ada" });

    const app = createPeopleApp().get(
      "/people/:id",
      needs("person.read", findBob),
      (context) => context.text(context.get("person").id),
    );

    expect(await send(null, "/people/bob", {}, app)).toMatchObject({
      status: 500,
      text: 'Grant: your app has a variable "person" already, and a route could not tell them apart. Give this one another name: needs(action, find, { as: "found" }).',
    });
  });

  test("with a name of its own, both are there", async () => {
    const { grant, send, sign } = start();

    sign("ada", { held: [] });

    const { needs } = hono({
      grant,
      who: (context: Context<Session>) => context.get("person").id,
    });

    const app = createPeopleApp()
      .get(
        "/people/:id",
        needs("person.read", findBob, { as: "found" }),
        needs("person.read", findBob, { as: "found" }),
        (context) =>
          context.json([context.get("person").id, context.get("found").id]),
      )
      .put(
        "/people/:id",
        needs("person.read", findBob, { as: "found" }),
        needs("person.rename", findBob, { as: "found" }),
        (context) => context.json({ done: true }),
      );

    expect(await send(null, "/people/bob", {}, app)).toMatchObject({
      text: '["ada","bob"]',
    });
    expect(
      await send(null, "/people/bob", { method: "PUT" }, app),
    ).toMatchObject({
      status: 403,
      text: '{"status":"forbidden","because":"row"}',
    });
  });

  test("and also no guest does, who has nobody there", async () => {
    const { grant, send, sign } = start();

    sign("bob", { held: [] });

    const { needs } = hono({
      grant,
      who: (context: Context<{ Variables: Record<string, unknown> }>) => {
        if (context.get("person") === undefined) {
          return null;
        }

        return "bob";
      },
    });

    const app = new Hono()
      .onError((error, context) => context.text(error.message, 500))
      .get("/people/:id", needs("person.read", findBob), (context) =>
        context.text("renamed"),
      );

    expect(await send(null, "/people/bob", {}, app)).toMatchObject({
      status: 500,
      text: 'Grant: `who` looks for whoever asks under "person", and would find this object there. Give it another name: needs("person.read", find, { as: "found" }).',
    });
  });

  test("and nobody does when a middleware goes on after the mistake", async () => {
    const { grant, send, sign } = start();

    sign("bob", { held: [] });

    const createApp = (
      who: (context: Context<{ Variables: Record<string, unknown> }>) => string,
    ) => {
      const { needs } = hono({
        grant,
        who: (context: Context<{ Variables: Record<string, unknown> }>) => {
          if (context.get("person") === undefined) {
            return null;
          }

          return who(context);
        },
      });

      return new Hono()
        .use(
          some(needs("person.read", findBob), async (_, next) => {
            await next();
          }),
        )
        .put("/", needs("person.rename", findBob, { as: "found" }), (context) =>
          context.text("renamed"),
        );
    };

    const unreadable = () => {
      throw new Error("There is no session in this object.");
    };

    for (const who of [() => "bob", unreadable]) {
      expect(
        await send(null, "/", { method: "PUT" }, createApp(who)),
      ).toMatchObject({
        status: 403,
        text: '{"status":"forbidden","because":"row"}',
      });
    }
  });

  test("a mistake that somebody caught has taken no name", async () => {
    const { grant, send, sign } = start();

    sign("bob", { held: [] });

    const { needs } = hono({
      grant,
      who: (context: Context<{ Variables: Record<string, unknown> }>) => {
        if (context.get("person") === undefined) {
          return null;
        }

        return "bob";
      },
    });

    const app = new Hono<{ Variables: { person: Person } }>()
      .onError((error, context) => context.text(error.message, 500))
      .use(
        some(needs("person.read", findBob), async (_, next) => {
          await next();
        }),
      )
      .use(async (context, next) => {
        context.set("person", ada);
        await next();
      })
      .get("/", needs("person.read", findBob), (context) =>
        context.text(context.get("person").id),
      );

    expect((await send(null, "/", {}, app)).text).toContain(
      'your app has a variable "person" already',
    );
  });

  test("and what was checked before is still there after a mistake that somebody caught", async () => {
    const { grant, send } = start();
    let asked = 0;

    const { needs } = hono({
      grant,
      who: () => {
        asked += 1;

        // With the object of the second check in place.
        if (asked === 4) {
          throw new Error("The sessions are down.");
        }

        return "admin";
      },
    });

    const find = () => openTicket;

    const app = new Hono().get(
      "/",
      needs("ticket.read", find),
      some(needs("ticket.delete", find), async (_, next) => {
        await next();
      }),
      (context) => context.text(context.get("ticket").id),
    );

    expect(await send(null, "/", {}, app)).toMatchObject({
      status: 200,
      text: "k1",
    });
  });

  test("a list may ask for the rights twice", async () => {
    const { rights, send } = start();

    const app = new Hono<Env>().get(
      "/",
      as("admin"),
      rights,
      rights,
      (context) => context.text("listed"),
    );

    expect(await send(null, "/", {}, app)).toMatchObject({ text: "listed" });
  });

  test("503 when somebody else asks and the object is not the reason, because then nobody can say who it is", async () => {
    const { grant, send } = start();
    const sessions = ["admin"];

    const { needs } = hono({ grant, who: () => sessions.shift() ?? null });

    const app = new Hono().get(
      "/",
      needs("ticket.read", () => openTicket),
      (context) => context.text("read"),
    );

    expect(await send(null, "/", {}, app)).toMatchObject({
      status: 503,
      text: '{"status":"unavailable"}',
    });
  });

  test("one name is one object, and what was checked for one is not done with the other", async () => {
    const { needs, send, sign } = start();

    sign("admin", { held: [{ role: "admin", on: "everywhere" }] });

    const own = { ...openTicket, id: "k3" };
    const find = () => ({ ...openTicket });
    const findOwn = () => own;

    const app = new Hono<Env>()
      .onError((error, context) => context.text(error.message, 500))
      .use(as("admin"))
      .put(
        "/move",
        needs("ticket.delete", find),
        needs("ticket.read", findOwn),
        (context) => context.text(`deleted ${context.get("ticket").id}`),
      )
      .put(
        "/named",
        needs("ticket.delete", find),
        needs("ticket.read", findOwn, { as: "into" }),
        (context) =>
          context.text(`${context.get("ticket").id} ${context.get("into").id}`),
      )
      // Two rows of two tables can have the same id.
      .put(
        "/mixed",
        needs("ticket.read", find, { as: "found" }),
        needs("webhook.send", () => ({ id: "k1" }), { as: "found" }),
        (context) => context.text("sent"),
      )
      .put(
        "/nameless",
        needs("ticket.create", () => ({ team: "t1" })),
        needs("ticket.create", () => ({ team: "t1" })),
        (context) => context.text("created"),
      )
      // The same one, and the database was asked twice.
      .put(
        "/again",
        needs("ticket.read", find),
        needs("ticket.delete", find),
        (context) => context.text("deleted"),
      );

    const ask = async (path: string) =>
      (await send(null, path, { method: "PUT" }, app)).text;

    expect(await ask("/named")).toBe("k1 k3");
    expect(await ask("/again")).toBe("deleted");
    expect(await ask("/move")).toBe(
      'Grant: "ticket" is another object already, from an earlier check, and a route could not tell them apart. Give one of them another name: needs(action, find, { as: "found" }).',
    );
    expect(await ask("/nameless")).toContain('"ticket" is another object');
    expect(await ask("/mixed")).toContain('"found" is another object');
  });

  test("and changes are for the object that they were checked for", async () => {
    const { needs, send } = start();

    const own = { ...openTicket, id: "k3" };
    const same = { note: "x" };

    const edit = (readFirst: () => object, readNext: () => object) =>
      new Hono<Env>()
        .onError((error, context) => context.text(error.message, 500))
        .put(
          "/",
          as("admin"),
          needs("ticket.edit", () => openTicket, { changes: readFirst }),
          needs("ticket.edit", () => own, { changes: readNext, as: "other" }),
          (context) => context.json(context.get("changes")),
        );

    const different = edit(
      () => ({ note: "x" }),
      () => ({ note: "y" }),
    );

    const together = edit(
      () => same,
      () => same,
    );

    expect((await send(null, "/", { method: "PUT" }, different)).text).toBe(
      'Grant: an earlier check has other "changes" already, and each of them was only asked about its own. Read them once, in a middleware in front of both.',
    );
    expect((await send(null, "/", { method: "PUT" }, together)).text).toBe(
      '{"note":"x"}',
    );
  });

  test("the names of Grant are for Grant", () => {
    const { needs } = start();
    const find = () => openTicket;

    // The types say so as well, and a cast or plain JavaScript knows nothing of them.
    for (const as of ["rights", "changes"]) {
      expect(() => {
        Reflect.apply(needs, undefined, ["ticket.read", find, { as }]);
      }).toThrow(`Grant: a route finds something else under "${as}".`);
    }
  });

  test("a variable `rights` of your own is not replaced", async () => {
    const { needs, send } = start();

    const app = new Hono<{ Variables: { session: null; rights: string } }>()
      .onError((error, context) => context.text(error.message, 500))
      .use(async (context, next) => {
        context.set("rights", "mine");
        await next();
      })
      .post(
        "/",
        needs("webhook.send", () => ({ id: "w1" })),
        (context) => context.text("ok"),
      );

    expect((await send(null, "/", { method: "POST" }, app)).text).toContain(
      '"rights" already',
    );
  });
});

test("an object without a field that a rule looks at is a mistake of the server, and no answer", async () => {
  const { needs, send } = start();
  const half: Ticket = { ...openTicket };

  Reflect.deleteProperty(half, "isLocked");

  const app = new Hono<Env>()
    .onError((error, context) => context.text(error.message, 500))
    .use(async (context, next) => {
      context.set("session", "admin");
      await next();
    })
    .delete(
      "/",
      needs("ticket.delete", () => half),
      (context) => context.json({ done: true }),
    );

  expect(await send(null, "/", { method: "DELETE" }, app)).toMatchObject({
    status: 500,
    text: 'Grant: "ticket.delete" looks at "isLocked", and the object came without it, or with something else in it. Load the whole object, and check what comes from outside before you ask.',
  });
});
