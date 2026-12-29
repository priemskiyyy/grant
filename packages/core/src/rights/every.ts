import type { Ever } from "src/types/Ever";
import type { Yes } from "src/types/Yes";

/**
 * All of them, as one answer. A clear "no" comes before an "unknown", and the first of them gives the reason.
 *
 * Moving something is two questions: about the object as it is, and as it will be.
 *
 * A list alone does not compile: it may be empty, and then nobody was asked, and the answer is yes. Put a question in front of it.
 *
 * @example
 * ```ts
 * every(rights.ticket.change(before), rights.ticket.change(after));
 * every(rights.team.invite(team), ...held.map(({ role }) => rights.team.give(role, team)));
 * ```
 */
export function every(): Yes;

export function every<const Answers extends [Ever, ...Ever[]]>(
  ...answers: Answers
): Answers[number] | Yes;

export function every(...answers: Ever[]): Ever {
  return (
    answers.find(({ status }) => status === "no") ??
    answers.find(({ status }) => status === "unknown") ?? { status: "yes" }
  );
}
