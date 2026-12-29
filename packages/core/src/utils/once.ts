/** Works something out when it is first asked for, and keeps it. */
export const once = <Input, Output>(
  run: (input: Input) => Output,
): ((input: Input) => Output) => {
  let kept: { output: Output } | null = null;

  return (input) => {
    kept = kept ?? { output: run(input) };

    return kept.output;
  };
};
