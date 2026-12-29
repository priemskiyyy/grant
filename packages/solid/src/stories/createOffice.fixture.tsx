import { createTestGrant } from "@priemskiyyy/grant/mock";
import type { ParentProps } from "solid-js";
import { GrantProvider } from "src/context/GrantProvider";
import { resources } from "src/stories/office.fixture";

/** An office and a place in it for a screen. */
export const createOffice = () => {
  const office = createTestGrant(resources, { who: { id: "ada" } });

  const wrapper = (props: ParentProps) => (
    <GrantProvider grant={office.grant}>{props.children}</GrantProvider>
  );

  return { ...office, wrapper };
};
