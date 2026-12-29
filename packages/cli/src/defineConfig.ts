import type { Grant, Resources } from "@priemskiyyy/grant";
import type { GrantConfig } from "src/types/GrantConfig";

/**
 * Your `grant.config.ts`, with the types of your rules.
 *
 * @example
 * ```ts
 * export default defineConfig({
 *   grant,
 *   find: { ticket: (id) => db.tickets.find(id) },
 *   attack: {
 *     ticket: {
 *       rows,
 *       ask: async ({ person, action, row }) =>
 *         (await send({ person, action, row })).status === 200,
 *     },
 *   },
 * });
 * ```
 */
export const defineConfig = <Rules extends Resources>(
  config: { grant: Grant<Rules> } & Omit<GrantConfig<NoInfer<Rules>>, "grant">,
) => config;
