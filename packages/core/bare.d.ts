// All that the core expects of the place where it runs, apart from the language itself. `tsconfig.bare.json` compiles it without a browser and without Node, so whoever needs more has to write it down here.

type AbortSignal = { aborted: boolean };

declare class AbortController {
  signal: AbortSignal;
  abort: () => void;
}

declare const setTimeout: (run: () => void, wait: number) => number;
declare const clearTimeout: (timer: number | undefined) => void;
declare const queueMicrotask: (run: () => void) => void;
