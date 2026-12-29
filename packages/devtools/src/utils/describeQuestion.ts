import type { Answer } from "@priemskiyyy/grant";

/** One question in a few words, such as `folder.delete f1`. */
export const describeQuestion = ({ action, on }: Answer) => {
  if (on === null) {
    return action;
  }

  return `${action} ${on}`;
};
