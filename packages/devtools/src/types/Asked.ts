import type { Answer, Decision } from "@priemskiyyy/grant";

/** One question of your app with the answer that it gets now. */
export type Asked = {
  answer: Answer;
  /** What it was before that, or `null` when it never was anything else. */
  before: Decision | null;
  /** Since when it is this answer. */
  at: number;
};
