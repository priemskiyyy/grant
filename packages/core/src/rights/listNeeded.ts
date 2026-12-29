import type { Plan } from "src/types/Plan";
import { unique } from "src/utils/unique";

/** Every field that a rule of this action looks at, whoever asks. So a `select` that forgot one is found by the first person and not by the last. */
export const listNeeded = (
  { roles, nevers, ways }: Plan,
  action: string,
): string[] => {
  const given = [...roles.values()].flatMap(
    ({ rules }) => rules.get(action) ?? [],
  );

  const forbidden = [...(nevers.get(action)?.values() ?? [])];

  return unique([
    ...[...given, ...forbidden].flat().map(({ field }) => field),
    ...[...ways.values()].flat().map(({ field }) => field),
    "id",
  ]);
};
