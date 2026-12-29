import type { AnyAsk } from "src/types/AnyAsk";
import type { NamesOf } from "src/types/NamesOf";
import type { QuestionOf } from "src/types/QuestionOf";
import { isRecord } from "src/utils/isRecord";

const isAsk = (value: unknown): value is AnyAsk =>
  typeof value === "function" && "where" in value && "ever" in value;

/**
 * A question by its whole name, for a menu that is a list or a package that works with every app. With a name that comes from outside it is `null` when there is no such action.
 *
 * @example
 * ```ts
 * const menu = ["ticket.reply", "ticket.delete"] as const;
 *
 * menu.filter((name) => question(rights, name).ever().status === "yes");
 * ```
 */
export function question<
  Given extends object,
  const Name extends NamesOf<Given>,
>(rights: Given, name: Name): QuestionOf<Given, Name>;

export function question(rights: object, name: string): AnyAsk | null;

export function question(rights: object, name: string): AnyAsk | null {
  const [type = "", ...rest] = name.split(".");
  const action = rest.join(".");

  if (!isRecord(rights) || !Object.hasOwn(rights, type)) {
    return null;
  }

  const one = rights[type];

  if (!isRecord(one) || !Object.hasOwn(one, action)) {
    return null;
  }

  const ask = one[action];

  if (!isAsk(ask)) {
    return null;
  }

  return ask;
}
