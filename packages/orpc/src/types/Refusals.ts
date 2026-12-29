import type { ActionNames, RefusalOf, Resources } from "@priemskiyyy/grant";
import type { RefusalSchema } from "src/types/RefusalSchema";

/** The errors of one action, or of all of them, for `.errors` of oRPC. */
export type Refusals<
  Rules extends Resources,
  Name extends ActionNames<Rules>,
> = {
  FORBIDDEN: {
    status: 403;
    data: RefusalSchema<
      Extract<RefusalOf<Rules, Name, object>, { status: "forbidden" }>
    >;
  };
  NOT_FOUND: { status: 404; data: RefusalSchema<{ status: "notFound" }> };
  SERVICE_UNAVAILABLE: {
    status: 503;
    data: RefusalSchema<{ status: "unavailable" }>;
  };
};
