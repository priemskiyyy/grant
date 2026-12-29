import type { Tree } from "@priemskiyyy/grant";
import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { findKind } from "src/findKind";
import { writeTree } from "src/trees/writeTree";

type Options = {
  tree: Tree;
  /** What the question looks at, whoever asks. */
  fields: string[];
  columns: object;
};

/** Writes a tree as a condition. A column that is missing is found at once, and not when the first admin comes. */
export const writeWhere = ({ tree, fields, columns }: Options): SQL => {
  const find = (field: string) => findKind(field, Reflect.get(columns, field));
  const kinds = new Map(fields.map((field) => [field, find(field)]));

  const written = writeTree(
    tree,
    "yes",
    (field) => kinds.get(field) ?? find(field),
  );

  if (typeof written !== "boolean") {
    return written;
  }

  // SQLite has no word for it in every version.
  if (written) {
    return sql`1 = 1`;
  }

  return sql`1 = 0`;
};
