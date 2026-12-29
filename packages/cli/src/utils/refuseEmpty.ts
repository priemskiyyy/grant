import { CommandError } from "src/utils/CommandError";

/** Nothing asked is no good news, so it is no report. */
export const refuseEmpty = (
  asked: unknown[],
  { name, type }: { name: string; type: string | undefined },
) => {
  if (asked.length > 0) {
    return;
  }

  throw new CommandError(
    type === undefined
      ? `Your config has no \`${name}\`, so there is nothing to ask.`
      : `Your config has no \`${name}\` for ${type}.`,
  );
};
