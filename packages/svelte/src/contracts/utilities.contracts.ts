import { Grant, resource } from "@priemskiyyy/grant";
import type { Decision, Rights } from "@priemskiyyy/grant";
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { expectTypeOf } from "vitest";
import { createFolder, resources } from "../stories/office.fixture.js";
import type { Current } from "../types/Current.js";
import type { GrantProviderProps } from "../types/GrantProviderProps.js";
import { useGrant } from "../utilities/useGrant.js";
import { useGrantStatus } from "../utilities/useGrantStatus.js";
import { useRights } from "../utilities/useRights.js";

const grant = new Grant({ resources });
const row = createFolder("f1");

/** The script of one screen with everything. */
export const screen = () => {
  const rights = useRights();
  const decision = useRights(({ folder }) => folder.delete(row));
  const names = useRights(({ folder }) => folder.read.ever());
  const status = useGrantStatus();

  expectTypeOf(rights).toEqualTypeOf<Current<Rights<typeof resources>>>();
  expectTypeOf(useGrant()).toEqualTypeOf<Current<Grant<typeof resources>>>();
  expectTypeOf(decision.current).toExtend<
    Decision<never, "viewer" | "editor", keyof typeof row>
  >();

  // @ts-expect-error there is no such action
  rights.current.folder.fly(row);

  // @ts-expect-error there is no such resource
  useRights((all) => all.ticket);

  // @ts-expect-error a decision is no yes or no, because it can be unknown as well
  const isAllowed: Current<boolean> = useRights((all) => all.folder.read(row));

  // @ts-expect-error an answer is read, and nobody writes it
  decision.current = { status: "yes" };

  return [status.current.status, names.current, isAllowed.current].join();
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
export const props = [
  { grant, loaded: { who: null, held: [] } },
  { grant: createTestGrant(resources).grant },
  // @ts-expect-error a Grant with other rules
  { grant: other },
  // @ts-expect-error somebody without an id
  { grant, loaded: { who: {}, held: [] } },
] satisfies GrantProviderProps[];
