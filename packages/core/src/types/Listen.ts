/**
 * Hears that the rights of somebody may be other ones than before. It never says which, because Grant asks for them.
 *
 * Calls `changed` after every change, and after a lost connection is back. Returns how to stop, and stopping twice is fine.
 *
 * @example
 * ```ts
 * const socket: Listen = ({ who, changed }) => {
 *   events.on(`rights:${who}`, changed);
 *
 *   return () => events.off(`rights:${who}`, changed);
 * };
 * ```
 */
export type Listen = (ask: { who: string; changed: () => void }) => () => void;
