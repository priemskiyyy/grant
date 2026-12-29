import { parseArgs } from "node:util";
import type { Order } from "src/types/Order";
import { CommandError } from "src/utils/CommandError";

const readAmount = (name: "runs" | "seed", text: string | undefined) => {
  if (text === undefined) {
    return {};
  }

  if (!/^\d{1,15}$/.test(text)) {
    throw new CommandError(`--${name} is a whole number, and not "${text}".`);
  }

  const amount = Number.parseInt(text, 10);

  if (name === "runs" && amount === 0) {
    throw new CommandError(
      "--runs has to be at least 1. A test that asked for nothing proves nothing.",
    );
  }

  return { [name]: amount };
};

export const readOrder = (given: string[]): Order => {
  const { values, positionals } = parseArgs({
    args: given,
    allowPositionals: true,
    options: {
      runs: { type: "string" },
      seed: { type: "string" },
      row: { type: "string" },
      guest: { type: "boolean" },
      check: { type: "boolean" },
      config: { type: "string" },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  const [name, ...words] = positionals;
  const { runs, seed, row, guest, check, config, json, help } = values;

  return {
    name,
    words,
    options: {
      ...readAmount("runs", runs),
      ...readAmount("seed", seed),
      ...(row !== undefined && { row }),
      ...(guest !== undefined && { isGuest: guest }),
      ...(check !== undefined && { isCheck: check }),
    },
    config: config ?? null,
    isJson: json,
    isHelp: help,
  };
};
