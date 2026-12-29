import type { Asked } from "src/types/Asked";
import { describeQuestion } from "src/utils/describeQuestion";

/** The newest first. One screen asks everything in the same moment, and then the names decide, so that no line jumps. */
export const compareAsked = (one: Asked, other: Asked) =>
  other.at - one.at ||
  describeQuestion(one.answer).localeCompare(describeQuestion(other.answer));
