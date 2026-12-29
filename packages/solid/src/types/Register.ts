/**
 * Tells the primitives which rules your app has. Extend it once, next to the Grant.
 *
 * @example
 * ```ts
 * declare module "@priemskiyyy/grant-solid" {
 *   interface Register {
 *     grant: typeof grant;
 *   }
 * }
 * ```
 */
export interface Register {}
