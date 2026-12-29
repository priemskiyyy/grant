import { Context } from "effect";

/** Whoever asks, from your session. */
export class CurrentUser extends Context.Service<
  CurrentUser,
  { id: string | null }
>()("app/CurrentUser") {}
