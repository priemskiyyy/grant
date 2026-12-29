import { isSame } from "@priemskiyyy/grant";
import type { Rights } from "@priemskiyyy/grant";
import { createMemo } from "solid-js";
import type { Accessor } from "solid-js";
import { useNow } from "src/primitives/internal/useNow";
import type { RegisteredRules } from "src/types/RegisteredRules";

const everything = (rights: Rights<RegisteredRules>): unknown => rights;

/**
 * What the person in front of the screen may do.
 *
 * With `select`, whoever reads it is told only when that answer changes. It may use props and signals, and follows them. Answers are compared by what they say, so a row of a long list keeps still while the others change.
 *
 * @example
 * ```tsx
 * const DeleteButton = (props: { folder: Folder }) => {
 *   const decision = useRights((rights) => rights.folder.delete(props.folder));
 *
 *   return <button disabled={decision().status !== "yes"}>Delete</button>;
 * };
 * ```
 */
export function useRights(): Accessor<Rights<RegisteredRules>>;

export function useRights<Selected>(
  select: (rights: Rights<RegisteredRules>) => Selected,
): Accessor<Selected>;

export function useRights(
  select: (rights: Rights<RegisteredRules>) => unknown = everything,
): Accessor<unknown> {
  const now = useNow("useRights()");
  const rights = createMemo(() => now().rights);

  return createMemo(() => select(rights()), undefined, { equals: isSame });
}
