import type { GrantErrorCode } from "src/types/GrantErrorCode";

/**
 * A mistake of the programmer, and never a "no" to a person. Its message says what to do.
 *
 * @example
 * ```ts
 * if (error instanceof GrantError && error.code === "bad resources") {
 *   // A rule is wrong, and the message names it.
 * }
 * ```
 */
export class GrantError extends Error {
  override name = "GrantError";
  code: GrantErrorCode;

  constructor(code: GrantErrorCode, message: string) {
    super(`Grant: ${message}`);
    this.code = code;
  }
}
