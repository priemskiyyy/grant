import type { Ref } from "src/types/Ref";

/**
 * The id of the person who asks.
 *
 * @example
 * ```ts
 * customer: { read: { author: me } }
 * ```
 */
export const me: Ref<"id", string> = { my: "id" };
