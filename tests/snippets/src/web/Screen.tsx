import { useRights } from "@priemskiyyy/grant-react";
import type { Folder } from "src/types/Folder";

const folder: Folder = {
  id: "f1",
  name: "Answers",
  team: "support",
  owner: "bob",
  isLocked: false,
};

/** A screen with one button, for whoever may press it. */
export const Screen = () => {
  const { status } = useRights((rights) => rights.folder.rename(folder));

  return (
    <button type="button" disabled={status !== "yes"}>
      Rename
    </button>
  );
};
