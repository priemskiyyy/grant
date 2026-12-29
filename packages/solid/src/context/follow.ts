import type { Grant } from "@priemskiyyy/grant";
import {
  createMemo,
  createRenderEffect,
  createSignal,
  onCleanup,
} from "solid-js";
import type { Accessor } from "solid-js";
import type { Moment } from "src/types/internal/Moment";
import type { RegisteredRules } from "src/types/RegisteredRules";

/** Follows a Grant, as long as this part of the page is there. */
export const follow = (
  getGrant: Accessor<Grant<RegisteredRules>>,
): Accessor<Moment> => {
  const [news, tell] = createSignal<undefined>(undefined, { equals: false });

  // An effect, because in a transition the Grant of before is still on the screen, and somebody has to hear it.
  createRenderEffect(() => {
    const { rights, status } = getGrant();

    onCleanup(rights.subscribe(() => tell()));
    onCleanup(status.subscribe(() => tell()));
    // It may have changed between the first look and now.
    tell();
  });

  return createMemo((): Moment => {
    news();

    const { rights, status } = getGrant();

    return { rights: rights.get(), status: status.get() };
  });
};
