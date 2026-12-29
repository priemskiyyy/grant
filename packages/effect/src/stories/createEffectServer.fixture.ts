import type { Grant } from "@priemskiyyy/grant";
import { Context, Effect, Layer, Schema } from "effect";
import { HttpRouter, HttpServer, HttpServerRequest } from "effect/http";
import {
  HttpApi,
  HttpApiBuilder,
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiMiddleware,
} from "effect/http-api";
import { effect } from "src/effect";
import { refusals } from "src/errors/refusals";
import { Ticket, tickets } from "src/stories/desk.fixture";
import type { resources } from "src/stories/desk.fixture";

class CurrentUser extends Context.Service<CurrentUser, { id: string | null }>()(
  "desk/CurrentUser",
) {}

class Session extends HttpApiMiddleware.Service<
  Session,
  { provides: CurrentUser; requires: never }
>()("desk/Session") {}

const Changes = Schema.Struct({
  team: Schema.optionalKey(Schema.String),
  state: Schema.optionalKey(Schema.Literals(["open", "closed"])),
  isLocked: Schema.optionalKey(Schema.Boolean),
  note: Schema.optionalKey(Schema.String),
});

const params = { id: Schema.String };
const options = { params, success: Schema.Unknown, error: refusals };

const Tickets = HttpApiGroup.make("tickets")
  .add(
    HttpApiEndpoint.get("list", "/tickets", {
      success: Schema.Unknown,
      error: refusals,
    }),
    HttpApiEndpoint.post("create", "/tickets", {
      payload: Ticket,
      success: Schema.Unknown,
      error: refusals,
    }),
    HttpApiEndpoint.get("read", "/tickets/:id", options),
    HttpApiEndpoint.post("reply", "/tickets/:id/reply", options),
    HttpApiEndpoint.patch("edit", "/tickets/:id", {
      ...options,
      payload: Changes,
    }),
    HttpApiEndpoint.delete("remove", "/tickets/:id", options),
  )
  .middleware(Session);

const Api = HttpApi.make("desk").add(Tickets);

const findTicket = (id: string) =>
  Effect.sync(() => tickets.find((ticket) => ticket.id === id));

const SessionLive = Layer.succeed(
  Session,
  Session.of((httpEffect) =>
    Effect.gen(function* () {
      const { headers } = yield* HttpServerRequest.HttpServerRequest;

      return yield* Effect.provideService(httpEffect, CurrentUser, {
        id: headers["x-session"] ?? null,
      });
    }),
  ),
);

/** A help desk with the HttpApi of Effect. */
export const createEffectServer = (grant: Grant<typeof resources>) => {
  const { needs, Rights, provide } = effect(grant, {
    who: Effect.map(CurrentUser, ({ id }) => id),
  });

  const listTickets = Effect.fn(function* () {
    const { ticket } = yield* Rights;

    return tickets.filter((one) => ticket.read(one).status === "yes");
  });

  const readTicket = Effect.fn(function* (id: string) {
    const found = yield* needs.ticket.read(yield* findTicket(id));
    const { ticket } = yield* Rights;

    return ticket.pick(found);
  });

  const replyToTicket = Effect.fn(function* (id: string) {
    return yield* needs.ticket.reply(yield* findTicket(id));
  });

  const editTicket = Effect.fn(function* (
    id: string,
    changes: typeof Changes.Type,
  ) {
    const found = yield* needs.ticket.edit(yield* findTicket(id), { changes });

    return { ...found, ...changes };
  });

  const removeTicket = Effect.fn(function* (id: string) {
    return yield* needs.ticket.delete(yield* findTicket(id));
  });

  // Around the handler and not in a middleware, which runs before the body is there.
  const Handlers = HttpApiBuilder.group(Api, "tickets", (handlers) =>
    handlers.handleAll({
      list: () => provide(listTickets()),
      create: ({ payload }) => provide(needs.ticket.create(payload)),
      read: ({ params: { id } }) => provide(readTicket(id)),
      reply: ({ params: { id } }) => provide(replyToTicket(id)),
      edit: ({ params: { id }, payload }) => provide(editTicket(id, payload)),
      remove: ({ params: { id } }) => provide(removeTicket(id)),
    }),
  );

  const { handler, dispose } = HttpRouter.toWebHandler(
    HttpApiBuilder.layer(Api).pipe(
      Layer.provide(Handlers),
      Layer.provide(SessionLive),
      Layer.provide(HttpServer.layerServices),
    ),
    { disableLogger: true },
  );

  return { answer: (request: Request) => handler(request), dispose };
};
