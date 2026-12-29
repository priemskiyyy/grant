/** Every way in which a role is allowed. One of them is enough. */
export const describeWays = (ways: string[]) => ways.join(", or ") || "nobody";
