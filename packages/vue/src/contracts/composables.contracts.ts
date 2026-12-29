import { Grant, resource } from "@priemskiyyy/grant";
import type { Decision, Rights } from "@priemskiyyy/grant";
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { useGrant } from "src/composables/useGrant";
import { useGrantStatus } from "src/composables/useGrantStatus";
import { useRights } from "src/composables/useRights";
import { GrantProvider } from "src/context/GrantProvider";
import type { GrantProviderProps } from "src/types/GrantProviderProps";
import { createFolder, resources } from "src/stories/office.fixture";
import { expectTypeOf } from "vitest";
import { h } from "vue";
import type { ComputedRef } from "vue";

const grant = new Grant({ resources });
const row = createFolder("f1");

/** The setup of one screen with everything. */
export const setup = () => {
  const rights = useRights();
  const decision = useRights(({ folder }) => folder.delete(row));
  const names = useRights(({ folder }) => folder.read.ever());
  const status = useGrantStatus();

  expectTypeOf(rights).toEqualTypeOf<ComputedRef<Rights<typeof resources>>>();
  expectTypeOf(useGrant()).toEqualTypeOf<
    ComputedRef<Grant<typeof resources>>
  >();
  expectTypeOf(decision.value).toExtend<
    Decision<never, "viewer" | "editor", keyof typeof row>
  >();

  // @ts-expect-error there is no such action
  rights.value.folder.fly(row);

  // @ts-expect-error there is no such resource
  useRights((all) => all.ticket);

  // @ts-expect-error a decision is no yes or no, because it can be unknown as well
  const isAllowed: ComputedRef<boolean> = useRights((all) =>
    all.folder.read(row),
  );

  // @ts-expect-error an answer is read, and nobody writes it
  decision.value = { status: "yes" };

  return [status.value.status, names.value, isAllowed.value].join();
};

const other = new Grant({
  resources: {
    ticket: resource<{ id: string }>()({
      can: ["read"],
      roles: { agent: ["read"] },
    }),
  },
});

/** Only a Grant with the rules that are registered fits, and one for a test does. */
export const providers = [
  h(GrantProvider, { grant, loaded: { who: null, held: [] } }),
  h(GrantProvider, { grant: createTestGrant(resources).grant }),
];

export const mistakes = [
  // @ts-expect-error a Grant with other rules
  { grant: other },
  // @ts-expect-error somebody without an id
  { grant, loaded: { who: {}, held: [] } },
] satisfies GrantProviderProps[];
