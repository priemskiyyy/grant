import { spell } from "src/utils/spell";

/** Whether one line of a lock says something about these actions. Where a role works, it works for all of them. */
export const isAbout = (
  fact: string,
  { type, actions }: { type: string; actions: string[] | undefined },
): boolean =>
  actions === undefined ||
  fact.startsWith(`${spell(type)} inside `) ||
  actions.some((action) =>
    ["by", "never"].some((word) =>
      fact.startsWith(`${spell(type)}.${spell(action)} ${word} `),
    ),
  );
