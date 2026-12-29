/**
 * Your server answered, and not with rights, or it said nothing for too long. Without a network, the error of `fetch` comes as it is.
 *
 * @example
 * ```ts
 * const status = grant.status.get();
 *
 * if (
 *   status.status === "failed" &&
 *   status.error instanceof HttpError &&
 *   status.error.status === 401
 * ) {
 *   signInAgain();
 * }
 * ```
 */
export class HttpError extends Error {
  override name = "HttpError";
  /** What the server answered with, or `null` when it said nothing. */
  status: number | null;

  constructor(message: string, status: number | null) {
    super(message);
    this.status = status;
  }
}
