/**
 * Leaves out what is not needed to fail: first halves, then smaller parts, until no single step can go. `fails` gives the problem, or `null`.
 */
export const shorten = async <Step, Problem>(
  steps: Step[],
  problem: Problem,
  fails: (steps: Step[]) => Promise<Problem | null>,
): Promise<{ steps: Step[]; problem: Problem }> => {
  let best = { steps, problem };
  let size = Math.ceil(steps.length / 2);

  while (size > 0) {
    let isShorter = false;

    for (let from = 0; from < best.steps.length; from += size) {
      const rest = best.steps.filter(
        (_, index) => index < from || index >= from + size,
      );

      const found = await fails(rest);

      if (found !== null) {
        best = { steps: rest, problem: found };
        isShorter = true;

        break;
      }
    }

    if (!isShorter) {
      size = Math.floor(size / 2);
    }
  }

  return best;
};
