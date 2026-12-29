import { Grant, resource } from "@priemskiyyy/grant";
import type { Decision, Rights } from "@priemskiyyy/grant";
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { Can } from "src/context/Can";
import { GrantProvider } from "src/context/GrantProvider";
import { useGrant } from "src/hooks/useGrant";
import { useGrantStatus } from "src/hooks/useGrantStatus";
import { useRights } from "src/hooks/useRights";
import { createFolder, resources } from "src/stories/office.fixture";
import { expectTypeOf } from "vitest";

const grant = new Grant({ resources });
const row = createFolder("f1");

/** One screen with everything, for the web. */
export const Screen = () => {
  const rights = useRights();
  const decision = useRights(({ folder }) => folder.delete(row));
  const names = useRights(({ folder }) => folder.read.ever());
  const status = useGrantStatus();

  expectTypeOf(rights).toEqualTypeOf<Rights<typeof resources>>();
  expectTypeOf(useGrant()).toEqualTypeOf<Grant<typeof resources>>();
  expectTypeOf(decision).toExtend<
    Decision<never, "viewer" | "editor", keyof typeof row>
  >();

  if (decision.status === "no" && decision.because === "role") {
    expectTypeOf(decision.needs).toEqualTypeOf<("viewer" | "editor")[]>();
  }

  // @ts-expect-error there is no such action
  rights.folder.fly(row);

  // @ts-expect-error there is no such resource
  useRights((all) => all.ticket);

  // @ts-expect-error a decision is no yes or no, because it can be unknown as well
  const isAllowed: boolean = useRights(({ folder }) => folder.read(row));

  return [status.status, names, isAllowed].join();
};

/** Only a Grant with the rules that are registered fits, and one for a test does. */
export const providers = [
  <GrantProvider key="app" grant={grant} loaded={{ who: null, held: [] }} />,
  <GrantProvider key="test" grant={createTestGrant(resources).grant} />,

  <GrantProvider
    key="other"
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
  />,

  // @ts-expect-error somebody without an id
  <GrantProvider key="nobody" grant={grant} loaded={{ who: {}, held: [] }} />,

  <Can key="can" right={({ folder }) => folder.read(row)}>
    {({ status }) => <button disabled={status !== "yes"}>Open</button>}
  </Can>,

  <Can key="closed" right={({ folder }) => folder.read(row)}>
    {/* @ts-expect-error what to show without a yes is a decision of the screen */}
    <button>Open</button>
  </Can>,
];
