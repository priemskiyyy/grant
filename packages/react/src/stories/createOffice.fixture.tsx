import { createTestGrant } from "@priemskiyyy/grant/mock";
import type { PropsWithChildren } from "react";
import { GrantProvider } from "src/context/GrantProvider";
import { resources } from "src/stories/office.fixture";

/** An office and a place in it for a screen. */
export const createOffice = () => {
  const office = createTestGrant(resources, { who: { id: "ada" } });

  const wrapper = ({ children }: PropsWithChildren) => (
    <GrantProvider grant={office.grant}>{children}</GrantProvider>
  );

  return { ...office, wrapper };
};
