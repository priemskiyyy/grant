import { Grant, resource } from "@priemskiyyy/grant";
import type { Decision, Rights } from "@priemskiyyy/grant";
import { createTestGrant } from "@priemskiyyy/grant/mock";
import type { Accessor } from "solid-js";
import { GrantProvider } from "src/context/GrantProvider";
import { useGrant } from "src/primitives/useGrant";
import { useGrantStatus } from "src/primitives/useGrantStatus";
import { useRights } from "src/primitives/useRights";
import { createFolder, resources } from "src/stories/office.fixture";
import { expectTypeOf } from "vitest";

const grant = new Grant({ resources });
const row = createFolder("f1");

/** One screen with everything. */
export const Screen = () => {
  const rights = useRights();
  const decision = useRights(({ folder }) => folder.delete(row));
  const names = useRights(({ folder }) => folder.read.ever());
  const status = useGrantStatus();

  expectTypeOf(rights).toEqualTypeOf<Accessor<Rights<typeof resources>>>();
  expectTypeOf(useGrant()).toEqualTypeOf<Accessor<Grant<typeof resources>>>();
  expectTypeOf(decision()).toExtend<
    Decision<never, "viewer" | "editor", keyof typeof row>
  >();

  // @ts-expect-error there is no such action
  rights().folder.fly(row);

  // @ts-expect-error there is no such resource
  useRights((all) => all.ticket);

  // @ts-expect-error a decision is no yes or no, because it can be unknown as well
  const isAllowed: Accessor<boolean> = useRights((all) => all.folder.read(row));

  // @ts-expect-error it has to be asked, or a button would stay as it was
  const isOff = decision.status !== "yes";

  return (
    <button disabled={isOff}>
      {[status().status, names(), isAllowed()].join()}
    </button>
  );
};

/** Only a Grant with the rules that are registered fits, and one for a test does. */
export const Providers = () => (
  <>
    <GrantProvider grant={grant} loaded={{ who: null, held: [] }}>
      <Screen />
    </GrantProvider>
    <GrantProvider grant={createTestGrant(resources).grant} />
    <GrantProvider
      // @ts-expect-error a Grant with other rules
      grant={
        new Grant({
          resources: {
            ticket: resource<{ id: string }>()({
              can: ["read"],
              roles: { agent: ["read"] },
            }),
          },
        })
      }
    />
    {/* @ts-expect-error somebody without an id */}
    <GrantProvider grant={grant} loaded={{ who: {}, held: [] }} />
  </>
);
