import { Grant } from "src/Grant";
import { me } from "src/rules/me";
import { my } from "src/rules/my";
import { resource } from "src/rules/resource";
import { matrix } from "src/testing/matrix";
import { expect, test } from "vitest";

type Order = { id: string; region: string; state: "paid" | "sent" };

const order = resource<Order, { id: string; regions: string[] }>()({
  can: ["read", "refund", "track"],
  roles: {
    boss: "everything",
    support: { read: "always", refund: { region: my("regions") } },
    anyone: { track: "always" },
  },
  never: { refund: { sent: { state: "sent" } } },
});

const grant = new Grant({ resources: { order } });
const row: Order = { id: "o", region: "eu", state: "sent" };
const who = { id: "ada", regions: ["us"] };

test("what a person decided, and what the rules say", () => {
  expect(
    matrix({
      grant,
      type: "order",
      row,
      who,
      expect: {
        nobody: { read: "role", refund: "role", track: "yes" },
        boss: { read: "yes", refund: "never sent", track: "yes" },
        support: { read: "yes", refund: "row", track: "yes" },
      },
    }),
  ).toEqual([]);

  expect(
    matrix({
      grant,
      type: "order",
      row,
      who,
      expect: {
        nobody: { read: "yes", refund: "role", track: "yes" },
        boss: { read: "yes", refund: "never", track: "role" },
        support: { read: "yes", refund: "yes", track: "yes" },
      },
    }),
  ).toEqual([
    "nobody order.read: expected yes, got role",
    "boss order.track: expected role, got yes",
    "support order.refund: expected yes, got row",
  ]);
});

test("a row that does not say enough, and an action that is not there", () => {
  const ticket = resource<{ id: string; owner: string }>()({
    can: ["read"],
    roles: { agent: { read: { owner: me } } },
  });

  const one = new Grant({ resources: { ticket } });

  const run = (options: object): unknown =>
    Reflect.apply(matrix, undefined, [
      { grant: one, type: "ticket", ...options },
    ]);

  expect(run({ row: { id: "t" }, expect: { agent: { read: "yes" } } })).toEqual(
    ["agent ticket.read: expected yes, got unknown fields owner"],
  );
  expect(
    run({ row: { id: "t", owner: "x" }, expect: { agent: { fly: "yes" } } }),
  ).toEqual(["agent ticket.fly: expected yes, got no such action"]);
});
