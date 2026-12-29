/** A longer timer goes off at once in JavaScript. It is a little more than 24 days. */
const LONGEST_TIMER = 2 ** 31 - 1;

const hasUnref = (timer: unknown): timer is { unref: () => void } =>
  typeof timer === "object" &&
  timer !== null &&
  "unref" in timer &&
  typeof timer.unref === "function";

/** Runs something later, and returns how to stop it. It keeps no Node running, and whoever waits longer than a timer can asks again when it goes off. */
export const wait = (run: () => void, time: number): (() => void) => {
  const timer = setTimeout(run, Math.min(time, LONGEST_TIMER));

  if (hasUnref(timer)) {
    timer.unref();
  }

  return () => clearTimeout(timer);
};
