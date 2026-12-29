import type { Grant, Resources } from "@priemskiyyy/grant";
import { attack, attackFields, attackList } from "@priemskiyyy/grant/testing";
import type { GrantConfig } from "src/types/GrantConfig";
import { listAsked } from "src/utils/listAsked";
import { refuseEmpty } from "src/utils/refuseEmpty";

type Attack = {
  type: string;
  /** Compares your server with these rules. */
  run: (grant: Grant<Resources>) => Promise<string[]>;
};

/** Every attack in your config, for all types or for the one that somebody named. `sent` hears of each request. */
export const listAttacks = (
  config: GrantConfig,
  { type, sent = () => {} }: { type: string | undefined; sent?: () => void },
): Attack[] => {
  const watch =
    <Attempt, Answer>(ask: (attempt: Attempt) => Answer) =>
    (attempt: Attempt) => {
      sent();

      return ask(attempt);
    };

  const attacks = [
    ...listAsked(config.attack, type).map(({ type: one, options }) => ({
      type: one,
      run: (grant: Grant<Resources>) =>
        attack({ ...options, grant, type: one, ask: watch(options.ask) }),
    })),
    ...listAsked(config.attackList, type).map(({ type: one, options }) => ({
      type: one,
      run: (grant: Grant<Resources>) =>
        attackList({ ...options, grant, type: one, ask: watch(options.ask) }),
    })),
    ...listAsked(config.attackFields, type).map(({ type: one, options }) => ({
      type: one,
      run: (grant: Grant<Resources>) =>
        attackFields({ ...options, grant, type: one, ask: watch(options.ask) }),
    })),
  ];

  refuseEmpty(attacks, { name: "attack", type });

  return attacks;
};
