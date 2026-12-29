import { useRights } from "src/hooks/useRights";
import type { CanProps } from "src/types/CanProps";

/**
 * Asks once for a part of a screen, where a hook would need a component of its own.
 *
 * @example
 * ```tsx
 * <Can right={(rights) => rights.folder.delete(folder)}>
 *   {({ status }) => <button disabled={status !== "yes"}>Delete</button>}
 * </Can>
 * ```
 */
export const Can = <Selected,>({ right, children }: CanProps<Selected>) =>
  children(useRights(right));
