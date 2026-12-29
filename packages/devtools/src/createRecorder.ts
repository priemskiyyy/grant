import { isSame } from "@priemskiyyy/grant";
import type { Diagnostics, Resources } from "@priemskiyyy/grant";
import type { Asked } from "src/types/Asked";
import type { Change } from "src/types/Change";
import type { Inspected } from "src/types/Inspected";
import type { Pretender } from "src/types/Pretender";
import type { Recorder } from "src/types/Recorder";
import type { RecorderOptions } from "src/types/RecorderOptions";
import type { Recording } from "src/types/Recording";
import { compareAsked } from "src/utils/compareAsked";
import { createBell } from "src/utils/createBell";
import { listChanges } from "src/utils/listChanges";

const NOBODY: Diagnostics = {
  who: null,
  revision: null,
  held: [],
  status: { status: "idle" },
};

/**
 * Remembers the last answers with their reasons, and what changed. Make it next to your Grant, or it misses what the first screen asked.
 *
 * It asks nothing itself, and has ids and no content.
 *
 * @example
 * ```ts
 * export const recorder = createRecorder({ grant, preview });
 *
 * console.log(describeRecording(recorder.get()));
 * ```
 */
export function createRecorder<Rules extends Resources>(
  options: RecorderOptions<Rules>,
): Recorder;

export function createRecorder({
  grant,
  preview = null,
  length = 500,
  now = Date.now,
}: {
  grant: Inspected;
  preview?: Pretender | null;
  length?: number;
  now?: () => number;
}): Recorder {
  const bell = createBell();

  // The one that was asked longest ago comes first, and goes first.
  const asked = new Map<string, Asked>();

  let changes: Change[] = [];
  let last = NOBODY;
  let trouble: string | null = null;
  let recording: Recording | null = null;

  const renew = () => {
    recording = null;
    bell.ring();
  };

  const follow = () => {
    const next = grant.diagnostics.get();
    const news = listChanges(last, next, { trouble, at: now() });

    last = next;
    trouble = news.trouble;
    changes = [...news.changes, ...changes].slice(0, length);
    renew();
  };

  const stops = [
    grant.diagnostics.subscribe(follow),
    preview?.seen.subscribe(renew),

    grant.answers.subscribe((answer) => {
      const { who, action, on, decision } = answer;
      const key = JSON.stringify([who, action, on]);
      const known = asked.get(key);

      asked.delete(key);

      if (known !== undefined && isSame(known.answer.decision, decision)) {
        asked.set(key, known);

        return;
      }

      asked.set(key, {
        answer,
        before: known?.answer.decision ?? null,
        at: now(),
      });

      for (const oldest of asked.keys()) {
        if (asked.size <= length) {
          break;
        }

        asked.delete(oldest);
      }

      renew();
    }),
  ];

  follow();

  const read = (): Recording => ({
    who: last.who,
    revision: last.revision,
    status: last.status,
    roles: last.held.map((held) => ({
      held,
      isOver: held.until !== undefined && held.until <= now(),
      unknown: grant.unknown([held]),
    })),
    seen: preview?.seen.get() ?? null,
    answers: [...asked.values()].sort(compareAsked),
    changes,
  });

  return {
    grant,
    preview,

    get: () => {
      recording = recording ?? read();

      return recording;
    },

    subscribe: bell.subscribe,

    clear: () => {
      asked.clear();
      changes = [];
      renew();
    },

    stop: () => {
      for (const stop of stops) {
        stop?.();
      }
    },
  };
}
