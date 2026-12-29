import type { Recording } from "src/types/Recording";

/** Who is here, and how the loading goes, such as `ada, revision 2, failed, try 3: 503`. */
export const describeStatus = ({ who, revision, status }: Recording) => {
  const known = `${who ?? "a guest"}, revision ${revision ?? "none"}, ${status.status}`;

  if (status.status !== "failed") {
    return known;
  }

  return `${known}, try ${status.failures}: ${status.message}`;
};
