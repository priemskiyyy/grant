import type { Ever } from "src/types/Ever";

/**
 * One of them is enough. While one is "unknown", it is not a "no" yet. When all say no, the first gives the reason.
 *
 * @example
 * ```ts
 * some(rights.ticket.close(ticket), rights.ticket.delete(ticket));
 * ```
 */
export const some = <const Answers extends [Ever, ...Ever[]]>(
  ...answers: Answers
): Answers[number] =>
  answers.find(({ status }) => status === "yes") ??
  answers.find(({ status }) => status === "unknown") ??
  answers[0];
