import type { ActionNames, Refusal, Resources } from "@priemskiyyy/grant";
import type { Refusals } from "src/types/Refusals";

/** Looks at what is really there. An error with the same code can come from your own procedure, and the client must not take it for one of these. */
const expect = (status: Refusal["status"]) => ({
  "~standard": {
    version: 1,
    vendor: "grant",
    validate: (value: unknown) => {
      const isIt =
        typeof value === "object" &&
        value !== null &&
        "status" in value &&
        value.status === status;

      if (isIt) {
        return { value };
      }

      return { issues: [{ message: `This is no "${status}" of Grant.` }] };
    },
  },
});

/**
 * The errors of `needs`, for `.errors()` of a procedure or of a contract. The client then knows every reason and the names of the rules, after `isDefinedError`.
 *
 * It needs only the type of your rules, so a contract that the browser loads does not bring them along.
 *
 * @example
 * ```ts
 * const contract = {
 *   removeFolder: oc
 *     .errors(refusals<typeof resources, "folder.delete">())
 *     .input(z.object({ id: z.string() })),
 * };
 *
 * const { error } = await safe(client.removeFolder({ id }));
 *
 * if (isDefinedError(error) && error.code === "FORBIDDEN") {
 *   say(error.data.because);
 * }
 * ```
 */
export function refusals<
  Rules extends Resources,
  Name extends ActionNames<Rules> = ActionNames<Rules>,
>(): Refusals<Rules, Name>;

export function refusals(): object {
  return {
    FORBIDDEN: { status: 403, data: expect("forbidden") },
    NOT_FOUND: { status: 404, data: expect("notFound") },
    SERVICE_UNAVAILABLE: { status: 503, data: expect("unavailable") },
  };
}
