import type { Ever } from "src/types/Ever";
import type { FieldOf } from "src/types/FieldOf";
import type { Tree } from "src/types/Tree";
import type { Why } from "src/types/Why";

/** One question, such as `rights.ticket.reply`. */
export type Ask<Row, Asked, Answer> = {
  /** May this person do it with this one? With `fields`: also change those. */
  (row: Asked, options?: { fields?: FieldOf<Row>[] }): Answer;
  /** Without an object, for a menu: is there anything that this person may do it to? */
  ever: () => Ever;
  /**
   * The same rule for a database. Give it to a package that makes a query of it.
   *
   * @throws {GrantError} `"not loaded"` before the rights are there, because an empty list would look like an answer.
   */
  where: () => Tree;
  /** Every field that this question looks at, whoever asks. An object has to have at least these. */
  needs: FieldOf<Row>[];
  /** Every step of the answer: each role of this person, each rule under `never`, and what they say about this one. For a log, an inspector, or whoever asks "why can I not". */
  why: (row: Asked, options?: { fields?: FieldOf<Row>[] }) => Why;
};
