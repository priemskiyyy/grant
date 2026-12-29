import type { GrantConfig } from "src/types/GrantConfig";
import { CommandError } from "src/utils/CommandError";
import { isRecord } from "src/utils/isRecord";

/** Your Grant may come from another copy of the package, so it is known by what it can do. */
const isConfig = (value: unknown): value is GrantConfig => {
  const grant = isRecord(value) ? value["grant"] : undefined;

  return (
    isRecord(grant) &&
    isRecord(grant["resources"]) &&
    typeof grant["list"] === "function"
  );
};

const readDefault = (from: unknown) => {
  if (!isRecord(from)) {
    return undefined;
  }

  return from["default"];
};

/** The config out of the module that somebody wrote. */
export const readConfig = (loaded: unknown) => {
  const main = readDefault(loaded);

  // Of a file for `require`, all of its exports are the default.
  const config = [main, readDefault(main)].find(isConfig);

  if (config === undefined) {
    throw new CommandError(
      "Your config has no Grant. It needs one as its default export: export default defineConfig({ grant })",
    );
  }

  return config;
};
