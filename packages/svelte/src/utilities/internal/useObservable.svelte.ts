import type { ObservableValue } from "@priemskiyyy/grant";
import { onMount } from "svelte";
import { createSubscriber } from "svelte/reactivity";
import type { Current } from "../../types/Current.js";

/**
 * Follows a value of a Grant, as long as somebody on the screen reads it. Whoever reads it anywhere else, such as in a click, gets the newest one, too.
 *
 * Until the page is awake it is `first`, which is what the server drew.
 */
export const useObservable = <Value>(
  find: () => ObservableValue<Value>,
  { isAwake, first }: { isAwake: () => boolean; first: Value },
): Current<Value> => {
  const source = $derived.by(() => {
    const observable = find();

    return { observable, listen: createSubscriber(observable.subscribe) };
  });

  // On the first page the provider is awake last of all, and whoever loads something in an `onMount` asks before that.
  let isMounted = $state(false);

  onMount(() => {
    isMounted = true;
  });

  return {
    get current() {
      if (!isAwake() && !isMounted) {
        return first;
      }

      source.listen();

      return source.observable.get();
    },
  };
};
