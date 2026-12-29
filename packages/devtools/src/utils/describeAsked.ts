import type { Asked } from "src/types/Asked";
import { describeAnswer } from "src/utils/describeAnswer";
import { describeQuestion } from "src/utils/describeQuestion";

/** One question with its answer, in the parts that a table shows. It says about whom it is when that is not the person who is here. */
export const describeAsked = (
  { answer, before }: Asked,
  who: string | null,
): string[] => {
  const parts = [describeQuestion(answer), describeAnswer(answer.decision)];

  if (before !== null) {
    parts.push(`was ${describeAnswer(before)}`);
  }

  if (answer.who !== who) {
    parts.push(`for ${answer.who ?? "a guest"}`);
  }

  return parts;
};
