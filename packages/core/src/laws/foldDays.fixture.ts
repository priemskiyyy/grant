import type { Role } from "src/laws/office.fixture";

/** One thing that happens in the life of an app. */
export type Step =
  /** `brings` is what the app knows already: nothing, what was true at first, or what is true now. */
  | {
      op: "start";
      who: "ada" | "bob" | null;
      brings: "nothing" | "old" | "new";
    }
  | { op: "refresh" | "dispose" }
  | {
      op: "change";
      who: "ada" | "bob";
      role: Role;
      /** So many milliseconds from now, or for good. */
      lasts: number | null;
      isHeard: boolean;
    }
  /** The load at this place in the line comes to its end. */
  | { op: "load"; at: number; how: "answers" | "is spoiled" | "fails" }
  | { op: "wait"; time: number };

/** What somebody sees who looks at the app after a step. */
export type Moment = {
  read: string;
  rename: string;
  status: string;
  /** Whether a new object came, and so every screen drew itself again. */
  isNew: boolean;
  /** Who is asked about right now, and whether anybody still wants to hear it. */
  line: string[];
};

type Truth = { revision: number; role: Role; until: number | null };

type Load = { who: string; turn: number; number: number; truth: Truth };

/**
 * What has to be shown, said a second time: all the answers that came for this person are kept, and the newest of them is what is known. Nothing is overwritten, so nothing can be overwritten in the wrong order.
 */
export const foldDays = (steps: Step[]): Moment[] => {
  const truths = new Map<string, Truth>();
  let line: Load[] = [];
  let now = 0;
  let turn = 0;
  let who: string | null = null;
  let isGuest = false;
  let answers: Truth[] = [];
  let asked = 0;
  let status = "idle";
  let failures = 0;
  let again: number | null = null;
  let shown = "";

  const FIRST: Truth = { revision: 1, role: "editor", until: null };
  const getTruth = (name: string): Truth => truths.get(name) ?? FIRST;

  const load = () => {
    if (who === null) {
      return;
    }

    asked += 1;
    again = null;
    status = "loading";
    line.push({ who, turn, number: asked, truth: getTruth(who) });
  };

  const leave = () => {
    turn += 1;
    who = null;
    isGuest = false;
    answers = [];
    status = "idle";
    failures = 0;
    again = null;
  };

  const getKnown = (): Truth | undefined =>
    [...answers].sort((one, other) => other.revision - one.revision)[0];

  const finish = (at: number, how: "answers" | "is spoiled" | "fails") => {
    const one = line[at % Math.max(line.length, 1)];

    line = line.filter((other) => other !== one);

    if (one === undefined || one.turn !== turn) {
      return;
    }

    const isNewest = one.number === asked;

    if (how === "answers") {
      answers.push(one.truth);

      if (isNewest) {
        failures = 0;
        status = "ready";
      }
    }

    if (how !== "answers" && isNewest) {
      failures += 1;
      again = now + Math.min(1_000 * 2 ** (failures - 1), 60_000);
      status = "failed";
    }
  };

  const wait = (time: number) => {
    const end = now + time;

    while (again !== null && again <= end) {
      now = again;
      load();
    }

    now = end;
  };

  const getRename = (role: Role, isKnown: boolean) => {
    if (!isKnown) {
      return "unknown";
    }

    if (role === "editor") {
      return "yes";
    }

    return "no";
  };

  const look = (): Moment => {
    const known = getKnown();
    const until = known?.until ?? null;
    const isOver = until !== null && until <= now;
    const role = known?.role ?? null;
    const isKnown = isGuest || known !== undefined;

    // Without a role there is nothing that ends.
    const content = role === null ? "nothing" : `${role} ${until} ${isOver}`;
    const next = `${turn} ${isKnown} ${content}`;
    const isNew = shown !== next;

    shown = next;

    return {
      read: isKnown ? "yes" : "unknown",
      rename: getRename(isOver ? null : role, isKnown),
      status:
        status === "failed" && known !== undefined
          ? "failed, and it shows what was known"
          : status,
      isNew,
      line: line.map(
        (one) => `${one.who}${one.turn === turn ? "" : ", for nobody"}`,
      ),
    };
  };

  look();

  return steps.map((step) => {
    if (step.op === "start") {
      if (step.who === null || step.who !== who) {
        leave();
        who = step.who;
        isGuest = who === null;
        status = isGuest ? "ready" : status;
      }

      if (step.who !== null && step.brings === "old") {
        answers.push(FIRST);
      }

      if (step.who !== null && step.brings === "new") {
        answers.push(getTruth(step.who));
      }

      load();
    }

    if (step.op === "refresh") {
      load();
    }

    if (step.op === "dispose") {
      leave();
    }

    if (step.op === "change") {
      truths.set(step.who, {
        revision: getTruth(step.who).revision + 1,
        role: step.role,
        until: step.lasts === null ? null : now + step.lasts,
      });

      if (step.isHeard && step.who === who) {
        load();
      }
    }

    if (step.op === "load") {
      finish(step.at, step.how);
    }

    if (step.op === "wait") {
      wait(step.time);
    }

    return look();
  });
};
