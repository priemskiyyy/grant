export const showProblem = (problem: unknown) => {
  window.alert(problem instanceof Error ? problem.message : `${problem}`);
};
