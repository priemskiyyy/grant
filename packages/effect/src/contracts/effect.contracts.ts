import { Grant } from "@priemskiyyy/grant";
import { Context, Effect } from "effect";
import { HttpApiEndpoint } from "effect/http-api";
import { effect } from "src/effect";
import type { FieldLocked } from "src/errors/FieldLocked";
import type { Hidden } from "src/errors/Hidden";
import type { Never } from "src/errors/Never";
import type { NoRole } from "src/errors/NoRole";
import type { NotThisRow } from "src/errors/NotThisRow";
import { refusals } from "src/errors/refusals";
import type { RightsUnavailable } from "src/errors/RightsUnavailable";
import { openTicket, resources } from "src/stories/desk.fixture";
import type { Ticket } from "src/stories/desk.fixture";
import type { RightsFor } from "src/types/RightsFor";
import { expectTypeOf } from "vitest";

class CurrentUser extends Context.Service<CurrentUser, { id: string }>()(
  "contracts/CurrentUser",
) {}

class NoSession {
  _tag = "NoSession" satisfies string;
}

const findSession = (): Effect.Effect<string, NoSession, CurrentUser> =>
  Effect.map(CurrentUser, ({ id }) => id);

const grant = new Grant({ resources });
const { needs, Rights, provide } = effect(grant, { who: findSession() });
const { ticket } = needs;

type Desk = RightsFor<typeof resources>;
type Wide = Ticket & { joined: string };

const wide: Wide = { ...openTicket, joined: "x" };

/** Every action has the errors that it can have, and no other. */
export const verifyErrors = () => {
  expectTypeOf(ticket.read(wide)).toEqualTypeOf<
    Effect.Effect<Wide, Hidden | NoRole | NotThisRow, Desk>
  >();
  expectTypeOf(ticket.delete(wide)).toEqualTypeOf<
    Effect.Effect<
      Wide,
      Hidden | NoRole | NotThisRow | ({ rule: "locked" } & Never),
      Desk
    >
  >();
  expectTypeOf(ticket.edit(wide, { changes: { team: "t2" } })).toEqualTypeOf<
    Effect.Effect<
      Wide,
      | Hidden
      | NoRole
      | NotThisRow
      | ({ fields: (keyof Ticket)[] } & FieldLocked),
      Desk
    >
  >();
};

/** The rights are asked for once, and what `who` needs and fails with is not lost. */
export const verifyRequest = () => {
  expectTypeOf(provide(Effect.succeed("done"))).toEqualTypeOf<
    Effect.Effect<string, NoSession | RightsUnavailable, CurrentUser>
  >();
  expectTypeOf(provide(ticket.read(wide))).toEqualTypeOf<
    Effect.Effect<
      Wide,
      Hidden | NoRole | NotThisRow | NoSession | RightsUnavailable,
      CurrentUser
    >
  >();
};

export const verifyHandling = () =>
  ticket.delete(wide).pipe(
    Effect.catchTags({
      Hidden: () => Effect.succeed("nothing here"),
      NoRole: ({ action }) => Effect.succeed(action),
      NotThisRow: () => Effect.succeed("not yours"),
      Never: ({ rule }) => {
        expectTypeOf(rule).toEqualTypeOf<"locked">();

        return Effect.succeed(rule);
      },
    }),
    (handled) => {
      expectTypeOf(handled).toEqualTypeOf<
        Effect.Effect<string | Wide, never, Desk>
      >();
    },
  );

export const list = Effect.gen(function* () {
  const rights = yield* Rights;

  return rights.ticket.read.ever();
});

export const endpoint = HttpApiEndpoint.delete("remove", "/tickets/:id", {
  error: refusals,
});

export const questions = [
  // There is no ticket yet, so a part of one is enough.
  ticket.create({ team: "t1" }),
  ticket.read(null),
];

export const mistakes = [
  // @ts-expect-error there is no such action
  ticket.fly(wide),

  // @ts-expect-error there is no such resource
  needs.person.read(wide),

  // @ts-expect-error half an object would be a defect at the first request
  ticket.read({ id: "k1" }),

  // @ts-expect-error a ticket has no colour
  ticket.edit(wide, { changes: { colour: "red" } }),

  // @ts-expect-error who asks is an id, and not the whole person
  effect(grant, { who: CurrentUser }),

  // @ts-expect-error only a `never` has a name
  ticket.read(wide).pipe(Effect.catchTag("Never", () => Effect.void)),
];
