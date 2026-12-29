import type { Env } from "hono";
import type { IsOne } from "src/types/internal/IsOne";
import type { IsSure } from "src/types/internal/IsSure";
import type { NameIn } from "src/types/internal/NameIn";
import type { Taken } from "src/types/internal/Taken";

/** The names of these are the messages of the compiler. */
type AddAsBecauseYourAppHasAVariable<Name extends string> = {
  as: `needs(action, find, { as: "found" }), and not "${Name}"`;
};

type AskForOneAction = { action: 'needs("folder.read", find)' };
type SayOneName = { as: 'needs(action, find, { as: "found" })' };

/** Everything when the route can find the object under one name that nobody else has. */
export type Free<TEnv extends Env, Name extends string, Options> =
  IsOne<Name> extends false
    ? AskForOneAction
    : IsSure<Options> extends false
      ? SayOneName
      : NameIn<Options, Name> extends Taken<TEnv>
        ? AddAsBecauseYourAppHasAVariable<NameIn<Options, Name>>
        : unknown;
