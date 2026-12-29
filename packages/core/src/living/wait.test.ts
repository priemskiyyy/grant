import { wait } from "src/living/wait";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("a timer in a browser is a number, and has nothing to let go of", () => {
  const stop = vi.fn();

  vi.stubGlobal("setTimeout", () => 7);
  vi.stubGlobal("clearTimeout", stop);
  wait(() => {}, 1)();

  expect(stop).toHaveBeenCalledWith(7);
});

test("in Node it keeps no process running", () => {
  const unref = vi.fn();

  vi.stubGlobal("setTimeout", () => ({ unref }));
  wait(() => {}, 1);

  expect(unref).toHaveBeenCalledOnce();
});

test("no timer is longer than JavaScript can wait, because such a one goes off at once", () => {
  const ask = vi.fn();

  vi.stubGlobal("setTimeout", ask);
  wait(() => {}, 365 * 86_400_000);

  expect(ask).toHaveBeenCalledWith(expect.any(Function), 2 ** 31 - 1);
});
