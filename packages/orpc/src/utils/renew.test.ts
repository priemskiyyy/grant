import type { Check } from "src/types/internal/Check";
import { renew } from "src/utils/renew";
import { expect, test } from "vitest";

const draft = (id: unknown): Check => ({
  person: "ada",
  name: "ticket",
  action: "ticket.create",
  row: { id },
});

test("two objects that nobody saved yet are not the same one", () => {
  for (const id of [null, undefined]) {
    expect(() => renew([draft(id)], draft(id))).toThrow(
      'Grant: "ticket" is another object already',
    );
  }

  expect(renew([draft("k1")], draft("k1"))).toEqual([draft("k1")]);
});

test("an object that nobody saved yet is still itself", () => {
  const one = draft(undefined);

  expect(renew([one], one)).toEqual([one]);
});
