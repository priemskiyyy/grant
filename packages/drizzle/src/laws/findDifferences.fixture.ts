import type { Tree } from "@priemskiyyy/grant";
import { holds } from "@priemskiyyy/grant";
import type { SQL } from "drizzle-orm";
import { writeWhere } from "src/writeWhere";

const listFields = (tree: Tree): string[] => {
  if ("no" in tree) {
    return listFields(tree.no);
  }

  if ("and" in tree) {
    return tree.and.flatMap(listFields);
  }

  if ("or" in tree) {
    return tree.or.flatMap(listFields);
  }

  return [tree.field];
};

type Options<Row> = {
  /** Several at once, because every query takes its time. */
  trees: Tree[];
  /** As Drizzle reads them. */
  rows: Row[];
  columns: object;
  /** What each condition says about each row. */
  ask: (conditions: SQL[]) => Promise<{ [name: string]: unknown }[]>;
  /** The query may find less than the check allows, and never more. */
  isStrict?: boolean;
};

/** The rows of which the database says something else than the code. */
export const findDifferences = async <Row extends { key: number }>({
  trees,
  rows,
  columns,
  ask,
  isStrict = false,
}: Options<Row>): Promise<string[]> => {
  const answers = await ask(
    trees.map((tree) => writeWhere({ tree, fields: [], columns })),
  );

  const byKey = new Map(answers.map((answer) => [answer.key, answer]));

  return trees.flatMap((tree, index) => {
    const fields = listFields(tree);

    return rows.flatMap((row) => {
      const said = byKey.get(row.key)?.[`${index}`];
      // SQLite says 1. Null is not true, and then a row is not in the list.
      const isListed = said === true || said === 1;

      if (isListed === holds(tree, row) || (isStrict && !isListed)) {
        return [];
      }

      return [
        `${JSON.stringify(tree)}: ${isListed ? "listed, and the check says no" : "not listed, and the check says yes"}: ${JSON.stringify(row, fields)}`,
      ];
    });
  });
};
