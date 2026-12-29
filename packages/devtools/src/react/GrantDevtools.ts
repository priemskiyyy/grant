import { useEffect } from "react";
import { mountDevtools } from "src/dom/mountDevtools";
import type { Recorder } from "src/types/Recorder";

/**
 * The button in the corner, for as long as this is on the page. It draws nothing on a server.
 *
 * @example
 * ```tsx
 * {recorder === null ? null : <GrantDevtools recorder={recorder} />}
 * ```
 */
export const GrantDevtools = ({ recorder }: { recorder: Recorder }) => {
  useEffect(() => mountDevtools({ recorder }), [recorder]);

  return null;
};
