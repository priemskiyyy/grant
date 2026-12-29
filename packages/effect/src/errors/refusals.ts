import { FieldLocked } from "src/errors/FieldLocked";
import { Hidden } from "src/errors/Hidden";
import { Never } from "src/errors/Never";
import { NoRole } from "src/errors/NoRole";
import { NotThisRow } from "src/errors/NotThisRow";
import { RightsUnavailable } from "src/errors/RightsUnavailable";

type Refusals = [
  typeof Hidden,
  typeof NoRole,
  typeof NotThisRow,
  typeof Never,
  typeof FieldLocked,
  typeof RightsUnavailable,
];

/**
 * Every reason why somebody may not, for an endpoint of `HttpApi`. Each one has its status.
 *
 * @example
 * ```ts
 * HttpApiEndpoint.delete("remove", "/folders/:id", { error: refusals });
 * ```
 */
export const refusals: Refusals = [
  Hidden,
  NoRole,
  NotThisRow,
  Never,
  FieldLocked,
  RightsUnavailable,
];
