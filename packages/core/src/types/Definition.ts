import type { CheckedNevers } from "src/types/CheckedNevers";
import type { Lock } from "src/types/Lock";
import type { Role } from "src/types/Role";
import type { Way } from "src/types/Way";

/** The rules of one kind of object, as you write them down. */
export type Definition<
  Row,
  Me,
  Action extends string,
  RoleName extends string,
  Never,
  Parent extends string,
  Locked extends keyof Row,
> = {
  /** Everything that somebody can do with it. `create` is asked before there is one. */
  can: Action[];
  /** What each role may do. `anyone` is a role that everybody has, also a guest. */
  roles: { [Name in RoleName]: Role<Row, NoInfer<Action>, Me> };
  /** Forbidden for everybody, also for an admin. */
  never?: Never & CheckedNevers<Never, Row, NoInfer<Action>, Me>;
  /** Where the id of a parent is found, so that a role on a team works on what is in the team. */
  inside?: { [Name in Parent]: Way<Row> | Way<Row>[] };
  /** Fields that only some roles see or change. */
  only?: { [Field in Locked]: Lock<NoInfer<RoleName>> };
};
