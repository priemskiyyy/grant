import { attackServer } from "src/commands/attackServer";
import { explain } from "src/commands/explain";
import { findUnknown } from "src/commands/findUnknown";
import { listRules } from "src/commands/listRules";
import { lockRules } from "src/commands/lockRules";
import { plantMistakes } from "src/commands/plantMistakes";
import { stressServer } from "src/commands/stressServer";
import type { Command } from "src/types/Command";

/** Every command under its name. The help is made of these. */
export const COMMANDS = new Map<string, Command>([
  ["list", listRules],
  ["why", explain],
  ["lock", lockRules],
  ["attack", attackServer],
  ["stress", stressServer],
  ["plant", plantMistakes],
  ["unknown", findUnknown],
]);
