/** What was on the screen, one line after the other. */
export const drawn: string[] = [];

/** Writes a line down while it is drawn. */
export const draw = (line: string) => {
  drawn.push(line);

  return line;
};
