import { Grant, me, resource } from "@priemskiyyy/grant";
import type { Held } from "@priemskiyyy/grant";
import { createMockAdapter } from "@priemskiyyy/grant/mock";
import { createPreview } from "src/createPreview";
import { createRecorder } from "src/createRecorder";

type Folder = { id: string; owner: string; isLocked: boolean };

export const resources = {
  folder: resource<Folder>()({
    can: ["read", "delete"],
    roles: {
      viewer: ["read"],
      editor: { read: "always", delete: { owner: me } },
    },
    never: { delete: { locked: { isLocked: true } } },
  }),
};

export const MINE: Folder = { id: "f1", owner: "ada", isLocked: false };
export const LOCKED: Folder = { id: "f2", owner: "ada", isLocked: true };

export const EDITOR: Held = { role: "editor", on: "everywhere" };

/** An app with a server in your hands, and somebody who looks at it. */
export const createOffice = () => {
  const server = createMockAdapter<typeof resources>();
  const preview = createPreview(server.adapter);
  const clock = { time: Date.UTC(2026, 11, 28, 10) };
  const now = () => clock.time;
  const grant = new Grant({ resources, adapter: preview.adapter, now });
  const recorder = createRecorder({ grant, preview, now });

  const give = (...held: Held[]) => {
    server.change({ who: { id: "ada" }, held });
  };

  give(EDITOR);

  return {
    server,
    preview,
    grant,
    recorder,
    clock,
    give,

    /** Everything that was on its way has arrived. */
    settle: () => new Promise<void>((resolve) => setTimeout(resolve, 0)),
  };
};
