import { createFolder } from "src/stories/office.fixture";
import { useGrantStatus } from "src/primitives/useGrantStatus";
import { useRights } from "src/primitives/useRights";

/** What was on the screen, one line after the other. */
export const drawn: string[] = [];

export const Page = () => {
  const status = useGrantStatus();
  const rename = useRights(({ folder }) => folder.rename(createFolder("f1")));

  const line = () => {
    const words = `${rename().status}, ${status().status}`;

    drawn.push(words);

    return words;
  };

  return <p>{line()}</p>;
};
