import { GrantError } from "src/errors/GrantError";
import { expect, test } from "vitest";

test("it says who speaks, and has a code for the program", () => {
  const error = new GrantError("bad resources", "ticket has no such role.");

  expect(error).toBeInstanceOf(Error);
  expect(error.name).toBe("GrantError");
  expect(error.message).toBe("Grant: ticket has no such role.");
  expect(error.code).toBe("bad resources");
});
