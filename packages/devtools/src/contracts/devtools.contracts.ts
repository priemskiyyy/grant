import { Grant, resource } from "@priemskiyyy/grant";
import type { Adapter, Held } from "@priemskiyyy/grant";
import { createPreview } from "src/createPreview";
import { createRecorder } from "src/createRecorder";
import { mountDevtools } from "src/dom/mountDevtools";
import { resources } from "src/stories/createOffice.fixture";
import { expectTypeOf } from "vitest";

const adapter: Adapter<typeof resources> = {
  load: async ({ who }) => ({ who: { id: who }, held: [], revision: 1 }),
};

const preview = createPreview(adapter);

// It stands where the real one stood.
expectTypeOf(preview.adapter).toEqualTypeOf<Adapter<typeof resources>>();
expectTypeOf(preview.seen.get()).toEqualTypeOf<Held[] | null>();

export const grant = new Grant({ resources, adapter: preview.adapter });

preview.see();
preview.see(
  { role: "viewer", on: "everywhere" },
  { role: "editor", on: { type: "folder", id: "f1" } },
  { role: { name: "Archive", can: ["folder.read"] }, on: "everywhere" },
);

// @ts-expect-error the rules have no such role
preview.see({ role: "ghost", on: "everywhere" });

// @ts-expect-error the rules have no such action
preview.see({ role: { name: "a", can: ["folder.fly"] }, on: "everywhere" });

// In a release there is no preview, and then it is `null`.
createRecorder({ grant, preview: null });

const recorder = createRecorder({ grant, preview });

expectTypeOf(mountDevtools({ recorder })).toEqualTypeOf<() => void>();

const other = new Grant({
  resources: {
    song: resource<{ id: string }>()({
      can: ["play"],
      roles: { fan: ["play"] },
    }),
  },
});

// @ts-expect-error the preview belongs to another Grant
createRecorder({ grant: other, preview });

// @ts-expect-error the panel shows what a recorder has heard, because the first screen asked before it was there
mountDevtools({ grant });
