import type { Recording } from "src/types/Recording";
import { describeAsked } from "src/utils/describeAsked";
import { describeChange } from "src/utils/describeChange";
import { describeHeldNow } from "src/utils/describeHeldNow";
import { describeSeen } from "src/utils/describeSeen";
import { describeStatus } from "src/utils/describeStatus";
import { formatTime } from "src/utils/formatTime";

const describeSection = (name: string, lines: string[]) => [
  "",
  name,
  ...(lines.length > 0 ? lines : ["none"]).map((line) => `  ${line}`),
];

/**
 * Everything as a text, for a screen on a phone, a bug report or a coding agent. The times are in UTC.
 *
 * @example
 * ```ts
 * console.log(describeRecording(recorder.get()));
 * ```
 */
export const describeRecording = (recording: Recording): string => {
  const { who, roles, seen, answers, changes } = recording;

  return [
    describeStatus(recording),
    ...(seen === null
      ? []
      : [
          `The screen pretends: ${describeSeen(seen)}. The server knows nothing of it.`,
        ]),
    ...describeSection("Roles", roles.map(describeHeldNow)),
    ...describeSection(
      "Answers",
      answers.map((asked) =>
        [formatTime(asked.at), ...describeAsked(asked, who)].join("  "),
      ),
    ),
    ...describeSection(
      "Changes",
      changes.map(
        (change) => `${formatTime(change.at)}  ${describeChange(change)}`,
      ),
    ),
  ].join("\n");
};
