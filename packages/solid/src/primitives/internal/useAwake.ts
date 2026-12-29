import { createSignal, onMount, sharedConfig } from "solid-js";
import type { Accessor, Setter } from "solid-js";
import { isServer } from "solid-js/web";

type Round = { isAwake: Accessor<boolean>; setIsAwake: Setter<boolean> };

/** Everything that wakes up at once shares one signal, so that a status is not awake before the rights. */
let round: Round | null = null;

const createRound = () => {
  const [isAwake, setIsAwake] = createSignal(false);

  // Solid keeps every `onMount` waiting while any `lazy` part of the page is loading, and the buttons work already. By then all of this round took over what the server drew.
  queueMicrotask(() => {
    round = null;
    setIsAwake(true);
  });

  return { isAwake, setIsAwake };
};

/** Whether this part of the page says what is true now. Before that it says what the server drew, or Solid would not find it. */
export const useAwake = (): Accessor<boolean> => {
  const isWakingUp =
    sharedConfig.context !== undefined && sharedConfig.context !== null;

  // On a server the provider says nothing else than what is drawn.
  if (isServer || !isWakingUp) {
    return () => true;
  }

  round = round ?? createRound();

  const { isAwake, setIsAwake } = round;

  onMount(() => {
    setIsAwake(true);
  });

  return isAwake;
};
