/** Lines with their first part as wide as the widest one. */
export const formatTable = (lines: [string, string][]) => {
  const width = Math.max(0, ...lines.map(([first]) => first.length));

  return lines
    .map(([first, second]) => `${first.padEnd(width)}  ${second}`)
    .join("\n");
};
