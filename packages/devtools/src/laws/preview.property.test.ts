import type { Held } from "@priemskiyyy/grant";
import fc from "fast-check";
import { createOffice } from "src/stories/createOffice.fixture";
import { describe, expect, test } from "vitest";

type Role = "viewer" | "editor";

type Step =
  | { type: "see"; roles: Role[] }
  | { type: "give"; roles: Role[] }
  | { type: "stop" | "pause" | "resume" | "wait" };

const roles = fc.uniqueArray(fc.constantFrom<Role>("viewer", "editor"));

const step: fc.Arbitrary<Step> = fc.oneof(
  fc.record({ type: fc.constant("see"), roles }),
  fc.record({ type: fc.constant("give"), roles }),
  fc.record({ type: fc.constantFrom("stop", "pause", "resume", "wait") }),
);

const list = (names: Role[]) =>
  names.map((role) => ({ role, on: "everywhere" }) satisfies Held);

/** Lets somebody and the server do all of it, in this order. */
const play = async (steps: Step[]) => {
  const { grant, preview, server, give, settle } = createOffice();
  let truth: Role[] = ["editor"];

  await grant.start({ who: "ada" });

  for (const one of steps) {
    if (one.type === "see") {
      preview.see(...list(one.roles));
    } else if (one.type === "give") {
      truth = one.roles;
      give(...list(one.roles));
    } else if (one.type === "stop") {
      preview.stop();
    } else if (one.type === "wait") {
      await settle();
    } else {
      server[one.type]();
    }
  }

  server.resume();
  await settle();

  return { grant, preview, settle, truth: list(truth) };
};

describe("a preview, in whatever order things happen", () => {
  test("the screen shows what is pretended, and otherwise what the server said last", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(step, { maxLength: 12 }), async (steps) => {
        const { grant, preview, truth } = await play(steps);

        expect(grant.diagnostics.get().held).toEqual(
          preview.seen.get() ?? truth,
        );
        expect(grant.status.get()).toEqual({ status: "ready" });
      }),
    );
  });

  test("afterwards the screen shows the truth", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(step, { maxLength: 12 }), async (steps) => {
        const { grant, preview, settle, truth } = await play(steps);

        preview.stop();
        await settle();

        expect(grant.diagnostics.get().held).toEqual(truth);
      }),
    );
  });
});
