import { refusals } from "@priemskiyyy/grant-effect";
import { Schema } from "effect";
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api";

const params = { id: Schema.String };

const Changes = Schema.Struct({
  team: Schema.optionalKey(Schema.String),
  note: Schema.optionalKey(Schema.String),
});

const Desk = HttpApiGroup.make("desk").add(
  HttpApiEndpoint.delete("remove", "/folders/:id", {
    params,
    error: refusals,
  }),
  HttpApiEndpoint.patch("edit", "/tickets/:id", {
    params,
    payload: Changes,
    success: Schema.Unknown,
    error: refusals,
  }),
);

export const Api = HttpApi.make("app").add(Desk);
