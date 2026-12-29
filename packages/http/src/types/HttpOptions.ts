import type { Listen } from "@priemskiyyy/grant";

export type HttpOptions = {
  /** Where your server says what somebody may do, or a function for another place for each person. */
  url: string | ((who: string) => string);
  /** Asked before every load, because a token gets old. */
  headers?: () =>
    { [name: string]: string } | Promise<{ [name: string]: string }>;
  /** After so many milliseconds without an answer the server counts as gone. 10 seconds by default. */
  timeout?: number;
  /** Your own `fetch`, for the cookies of another origin or for a test. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  /** What says that something may have changed, such as `wake()` and `every(60_000)`. Without any, only `grant.refresh()` loads again. */
  listen?: Listen[];
};
