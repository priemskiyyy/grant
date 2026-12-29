import type { Tree } from "@priemskiyyy/grant";
import type { Group } from "src/types/Group";

type Branch = Exclude<Tree, { field: string }>;

const isBranch = (tree: Tree): tree is Branch => !("field" in tree);

const toGroup = (leaf: Exclude<Tree, Branch>): Group => {
  if (leaf.op === "is" || leaf.op === "has") {
    return { field: leaf.field, op: leaf.op, values: [leaf.value] };
  }

  return { field: leaf.field, op: leaf.op, value: leaf.value };
};

/** Puts what is said about one field into one question. Somebody in a thousand teams gives one list to the database, and not a thousand conditions. */
export const groupLeaves = (
  trees: Tree[],
): { branches: Branch[]; groups: Group[] } => {
  const branches = trees.filter(isBranch);
  const lists = new Map<string, Extract<Group, { op: "is" | "has" }>>();
  const limits: Group[] = [];

  for (const tree of trees) {
    if (isBranch(tree)) {
      continue;
    }

    const group = toGroup(tree);

    if (!("values" in group)) {
      limits.push(group);

      continue;
    }

    const key = `${group.op} ${group.field}`;
    const known = lists.get(key);

    if (known !== undefined) {
      known.values.push(...group.values);
    } else {
      lists.set(key, group);
    }
  }

  return { branches, groups: [...lists.values(), ...limits] };
};
