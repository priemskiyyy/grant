/** One difference between two locks. `more`: somebody may do more than before. `less`: less. `other`: a condition is another one, and only a person knows which of the two is wider. */
export type LockChange = {
  change: "more" | "less" | "other";
  fact: string;
  before: string[] | null;
  after: string[] | null;
};
