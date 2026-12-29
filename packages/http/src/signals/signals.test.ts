// @vitest-environment jsdom
import { every } from "src/signals/every";
import { foreground } from "src/signals/foreground";
import { wake } from "src/signals/wake";
import { expect, onTestFinished, test, vi } from "vitest";

const hear = (listen: ReturnType<typeof wake>) => {
  const changed = vi.fn();
  const stop = listen({ who: "ada", changed });

  onTestFinished(stop);

  return { changed, stop };
};

test("every: again and again, until it stops", () => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });

  const { changed, stop } = hear(every(1_000));

  vi.advanceTimersByTime(2_999);

  expect(changed).toHaveBeenCalledTimes(2);

  stop();
  vi.advanceTimersByTime(9_000);

  expect(changed).toHaveBeenCalledTimes(2);
});

test("wake: when somebody comes back to the tab, and when the network does", () => {
  const { changed, stop } = hear(wake());
  const visibility = vi.spyOn(document, "visibilityState", "get");

  const turn = (state: "hidden" | "visible") => {
    visibility.mockReturnValue(state);
    document.dispatchEvent(new Event("visibilitychange"));
  };

  turn("hidden");

  expect(changed).toHaveBeenCalledTimes(0);

  turn("visible");

  expect(changed).toHaveBeenCalledTimes(1);

  window.dispatchEvent(new Event("online"));

  expect(changed).toHaveBeenCalledTimes(2);

  stop();
  turn("visible");
  window.dispatchEvent(new Event("online"));

  expect(changed).toHaveBeenCalledTimes(2);
});

test("wake: nothing happens where there is no tab", () => {
  vi.stubGlobal("document", undefined);
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });

  const { changed, stop } = hear(wake());

  window.dispatchEvent(new Event("online"));
  stop();

  expect(changed).not.toHaveBeenCalled();
});

test("foreground: when somebody comes back to the app", () => {
  const listeners = new Set<(state: string) => void>();

  const { changed, stop } = hear(
    foreground({
      addEventListener: (_, listener) => {
        listeners.add(listener);

        return { remove: () => listeners.delete(listener) };
      },
    }),
  );

  const turn = (state: string) => {
    listeners.forEach((listener) => listener(state));
  };

  turn("background");
  turn("inactive");

  expect(changed).not.toHaveBeenCalled();

  turn("active");

  expect(changed).toHaveBeenCalledTimes(1);

  stop();

  expect(listeners.size).toBe(0);
});
