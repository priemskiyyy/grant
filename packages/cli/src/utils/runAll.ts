/** One after the other, because they share one server. */
export const runAll = async (runs: (() => Promise<string[]>)[]) => {
  const problems: string[] = [];

  for (const run of runs) {
    problems.push(...(await run()));
  }

  return problems;
};
