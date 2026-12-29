import { loadTickets } from "src/loadTickets";
import { setPerson } from "src/session";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("nobody gets the tickets of whoever had the phone before", async () => {
  let answer = (_: Response) => {};

  vi.stubGlobal(
    "fetch",
    () =>
      new Promise<Response>((resolve) => {
        answer = resolve;
      }),
  );
  setPerson("ada");

  const loading = loadTickets();

  setPerson("eve");
  answer(Response.json([]));

  expect(await loading).toBeNull();
});

test("whoever still has the phone gets theirs, and a note only when the server sent one", async () => {
  const ticket = {
    id: "k1",
    title: "Refund",
    team: "support",
    author: "eve",
    assignee: null,
    state: "open",
  };

  vi.stubGlobal("fetch", async () => Response.json([ticket]));
  setPerson("eve");

  expect(await loadTickets()).toEqual([{ ...ticket, note: "" }]);
});
