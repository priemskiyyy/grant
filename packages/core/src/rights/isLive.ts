import type { Kept } from "src/types/Kept";

/** At the moment of `until` it is over. */
export const isLive = ({ until }: Kept, now: number): boolean =>
  until === undefined || until > now;
