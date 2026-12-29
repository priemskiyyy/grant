import type { Diagnostics } from "src/types/Diagnostics";
import type { Living } from "src/types/Living";
import type { Resources } from "src/types/Resources";

const describe = (error: unknown) => {
  if (error instanceof Error) {
    return error.message;
  }

  return `${typeof error === "string" ? error : typeof error}`;
};

export const getDiagnostics = <Rules extends Resources>({
  who,
  known,
  status,
  failures,
}: Living<Rules>): Diagnostics => ({
  who,
  revision: known?.revision ?? null,
  held: known?.person.held ?? [],
  status:
    status.status === "failed"
      ? { status: "failed", message: describe(status.error), failures }
      : status,
});
