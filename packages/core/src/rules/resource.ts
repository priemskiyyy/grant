import type { Definition } from "src/types/Definition";
import type { Facts } from "src/types/Facts";
import type { Lock } from "src/types/Lock";
import type { Resource } from "src/types/Resource";
import type { Role } from "src/types/Role";
import type { Where } from "src/types/Where";
import type { Who } from "src/types/Who";

type NoRules = { [Name in never]: never };

/**
 * The rules of one kind of object, as data. Nothing in them is a function, so the server, the database and the button read the same ones.
 *
 * With a second type, a fact that a rule looks at and nobody loads does not compile: `resource<Order, Person>()`.
 *
 * @example
 * ```ts
 * const ticket = resource<Ticket>()({
 *   can: ["read", "reply", "delete"],
 *   roles: {
 *     admin: "everything",
 *     agent: { read: "always", reply: { assignee: me } },
 *   },
 *   never: { delete: { locked: { isLocked: true } } },
 *   inside: { team: "team" },
 *   only: { note: { read: ["agent"] } },
 * });
 * ```
 */
export const resource =
  <Row extends { id: string }, Me extends Facts<Me> = Who>() =>
  <
    const Action extends string,
    const RoleName extends string,
    const Never extends {
      [Name in NoInfer<Action>]?: { [rule: string]: Where<Row, Me> };
    } = NoRules,
    const Parent extends string = never,
    const Locked extends keyof Row & string = never,
  >(
    definition: Definition<Row, Me, Action, RoleName, Never, Parent, Locked>,
  ): Resource<
    Row,
    Me,
    Action,
    { [Name in RoleName]: Role<Row, Action, Me> },
    Never,
    { [Name in Parent]: unknown },
    { [Field in Locked]: Lock<RoleName> }
  > =>
    definition;
