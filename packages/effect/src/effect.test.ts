import { Grant, GrantError } from "@priemskiyyy/grant";
import type { Loaded } from "@priemskiyyy/grant";
import { Cause, Context, Effect, Exit, Fiber } from "effect";
import { effect } from "src/effect";
import { RightsUnavailable } from "src/errors/RightsUnavailable";
import { createGrant } from "src/stories/createGrant.fixture";
import { openTicket, resources, tickets } from "src/stories/desk.fixture";
import { describe, expect, test } from "vitest";

class CurrentUser extends Context.Service<CurrentUser, { id: string | null }>()(
  "test/CurrentUser",
) {}

const who = Effect.map(CurrentUser, ({ id }) => id);
const [first, second, third] = tickets;

const start = () => {
  const { grant, people, signals } = createGrant();
  const { needs, Rights, provide } = effect(grant, { who });

  const sign = (id: string, held: Loaded<typeof resources>["held"]) =>
    people.set(id, { who: { id, teams: ["t1"] }, held });

  sign("agent", [{ role: "agent", on: { type: "team", id: "t1" } }]);
  sign("admin", [{ role: "admin", on: { type: "team", id: "t1" } }]);

  /** Runs one request as somebody. */
  const run = <Value, Error>(
    id: string | null,
    request: Effect.Effect<Value, Error, CurrentUser>,
  ) =>
    Effect.runPromiseExit(Effect.provideService(request, CurrentUser, { id }));

  /** The error of a request that has to fail, without its stack. */
  const refuse = async <Value, Error extends object>(
    id: string | null,
    request: Effect.Effect<Value, Error, CurrentUser>,
  ) => {
    const exit = await run(id, Effect.flip(request));

    if (Exit.isFailure(exit)) {
      return null;
    }

    return { ...exit.value };
  };

  return { grant, signals, needs, Rights, provide, run, refuse };
};

describe("needs", () => {
  test("gives back what was found, so it can stand around a query", async () => {
    const { needs, provide, run } = start();

    expect(await run("agent", provide(needs.ticket.read(first)))).toEqual(
      Exit.succeed(first),
    );
  });

  test("has an error for every reason", async () => {
    const { needs, provide, refuse } = start();
    const { ticket } = needs;

    expect(await refuse("agent", provide(ticket.read(third)))).toEqual({
      _tag: "Hidden",
    });
    expect(await refuse("agent", provide(ticket.delete(first)))).toEqual({
      _tag: "NoRole",
      action: "ticket.delete",
    });
    expect(await refuse("agent", provide(ticket.reply(first)))).toEqual({
      _tag: "NotThisRow",
      action: "ticket.reply",
    });
    expect(await refuse("admin", provide(ticket.delete(second)))).toEqual({
      _tag: "Never",
      action: "ticket.delete",
      rule: "locked",
    });
    expect(
      await refuse(
        "agent",
        provide(ticket.edit(first, { changes: { isLocked: true } })),
      ),
    ).toEqual({
      _tag: "FieldLocked",
      action: "ticket.edit",
      fields: ["isLocked"],
    });
  });

  test("says the same about a hidden object and about none", async () => {
    const { needs, provide, refuse } = start();
    const hidden = await refuse("agent", provide(needs.ticket.delete(third)));

    expect(hidden).toEqual({ _tag: "Hidden" });

    for (const nothing of [null, undefined]) {
      expect(
        await refuse("agent", provide(needs.ticket.delete(nothing))),
      ).toEqual(hidden);
    }
  });

  test("dies when a field is missing that a rule looks at, and lets nobody in", async () => {
    const { needs, provide, run } = start();
    const half = { ...openTicket };

    Reflect.deleteProperty(half, "team");

    const exit = await run("admin", provide(needs.ticket.read(half)));

    expect(Exit.isFailure(exit) && Cause.hasDies(exit.cause)).toBe(true);
    expect(Exit.isFailure(exit) && Cause.squash(exit.cause)).toBeInstanceOf(
      GrantError,
    );
  });

  test("dies with rights that somebody put there by hand and nobody loaded", async () => {
    const { grant, needs, Rights, run } = start();
    const early = grant.rights.get();

    const exit = await run(
      "admin",
      Effect.provideService(needs.ticket.read(first), Rights, early),
    );

    expect(Exit.isFailure(exit) && Cause.squash(exit.cause)).toBeInstanceOf(
      RightsUnavailable,
    );
  });
});

describe("provide", () => {
  test("loads once for a request, and again for the next one", async () => {
    const { needs, Rights, provide, run, signals } = start();

    const request = provide(
      Effect.gen(function* () {
        const { ticket } = yield* Rights;
        const found = yield* needs.ticket.read(first);

        yield* needs.ticket.edit(found);

        return ticket.read(found).status;
      }),
    );

    expect(await run("admin", request)).toEqual(Exit.succeed("yes"));
    expect(signals).toHaveLength(1);
    expect(await run("agent", request)).toEqual(Exit.succeed("yes"));
    expect(signals).toHaveLength(2);
  });

  test("two people at the same time get their own rights", async () => {
    const { needs, provide, run } = start();
    const request = provide(needs.ticket.delete(first));

    const [admin, agent, guest] = await Promise.all([
      run("admin", request),
      run("agent", request),
      run(null, request),
    ]);

    expect([admin, agent, guest].map(Exit.isSuccess)).toEqual([
      true,
      false,
      false,
    ]);
  });

  test("fails when the rights could not be loaded, and keeps the reason for the log", async () => {
    const { needs, provide, run } = start();

    const exit = await run(
      "nobody",
      Effect.flip(provide(needs.ticket.read(first))),
    );

    const error = Exit.isSuccess(exit) ? exit.value : null;

    expect(error).toBeInstanceOf(RightsUnavailable);
    expect(error?.cause).toEqual(new Error("The database is down"));
  });

  test("the error of whoever finds the session is there too", async () => {
    const { grant } = createGrant();

    const { needs, provide } = effect(grant, {
      who: Effect.fail("no session"),
    });

    expect(
      await Effect.runPromise(
        Effect.flip(provide(needs.ticket.read(openTicket))),
      ),
    ).toBe("no session");
  });

  test("stops loading when nobody waits for the request any more", async () => {
    const signals: AbortSignal[] = [];

    const grant = new Grant({
      resources,
      adapter: {
        load: ({ signal }) => {
          signals.push(signal);

          return new Promise(() => {});
        },
      },
    });

    const { needs, provide } = effect(grant, { who: Effect.succeed("ada") });
    const waiting = Effect.runFork(provide(needs.ticket.read(first)));

    await expect.poll(() => signals).toHaveLength(1);
    await Effect.runPromise(Fiber.interrupt(waiting));

    expect(signals.map(({ aborted }) => aborted)).toEqual([true]);
  });

  test("the rights of one Grant are not the rights of another", async () => {
    const { needs, run } = start();
    const other = start();

    const exit = await run("admin", other.provide(needs.ticket.read(first)));

    expect(Exit.isFailure(exit) && Cause.hasDies(exit.cause)).toBe(true);
  });
});
