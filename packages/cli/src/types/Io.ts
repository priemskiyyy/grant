/** What the command reads and writes, so that a test can stand in for the process. Every path starts at the folder of the config. */
export type Io = {
  out: (text: string) => void;
  err: (text: string) => void;
  /** What your config exports. `null` looks for one under its usual name. */
  load: (file: string | null) => Promise<unknown>;
  /** `null` when there is no such file. */
  read: (file: string) => string | null;
  write: (file: string, text: string) => void;
};
